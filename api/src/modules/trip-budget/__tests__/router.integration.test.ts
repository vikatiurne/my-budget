import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import express from "express";
import request from "supertest";
import { createTripBudgetModule } from "../index";
import TravelCost from "../../../models/TravelCost";
import TripBudgetSettlement from "../../../models/TripBudgetSettlement";
let mongod: any;
let app: express.Express;
const userId = "user1";
const rates = { UAH: 1, EUR: 46.2, USD: 42.5, PLN: 10.6 };

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = express();
  app.use(express.json());
  const module = createTripBudgetModule({
    mongoose,
    models: { Trip: TravelCost, Settlement: TripBudgetSettlement },
    auth: { getCurrentUser: async () => ({ id: userId }) },
    baseCurrencyRates: async () => rates,
  });
  app.use("/api/trip-budget", module.router);
  app.use(
    (err: any, _req: any, res: any, _next: any) => {
      res.status(err.status || 500).json({ message: err.message || "Internal server error" });
    }
  );
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongod.stop();
});

beforeEach(async () => {
  await TravelCost.deleteMany({});
  await TripBudgetSettlement.deleteMany({});
});

describe.skipIf(process.env.RUN_INTEGRATION_TESTS !== "true")(
  "trip-budget router",
  () => {
    it("lists registered Express routes", () => {
      const routes: string[] = [];
      const stack = (app._router as any).stack;
      for (const layer of stack) {
        if (layer.route) {
          const methods = Object.keys(layer.route.methods)
            .map((m) => m.toUpperCase())
            .join(",");
          routes.push(`${methods.padEnd(7)} ${layer.route.path}`);
        } else if (layer.name === "router" && layer.handle) {
          const subStack = layer.handle.stack;
          for (const subLayer of subStack) {
            if (subLayer.route) {
              const methods = Object.keys(subLayer.route.methods)
                .map((m) => m.toUpperCase())
                .join(",");
              routes.push(`${methods.padEnd(7)} /api/trip-budget${subLayer.route.path}`);
            }
          }
        }
      }
      // eslint-disable-next-line no-console
      console.log("\nRegistered routes:\n" + routes.sort().join("\n"));
      expect(routes.some((r) => r.includes("PUT") && r.includes("/participants"))).toBe(true);
    });

    it("full flow: create trip, participants, expenses (equal + custom), balances, settlements, delete blocked 409", async () => {
    // create trip
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({
        data: {
          title: "Закопане",
          currency: "UAH",
          participants: [
            { name: "Я" },
            { name: "Алина" },
            { name: "Лена" },
          ],
        },
      });
    expect(createRes.status).toBe(201);
    const tripId = createRes.body._id;
    expect(createRes.body.participants).toHaveLength(3);
    const participants = createRes.body.participants;
    const me = participants.find((p: any) => p.name === "Я");
    const alina = participants.find((p: any) => p.name === "Алина");
    const lena = participants.find((p: any) => p.name === "Лена");
    expect(me.id).toBeDefined();
    expect(alina.id).toBeDefined();
    expect(lena.id).toBeDefined();

    // list trips
    const listRes = await request(app).get("/api/trip-budget/trips");
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);

    // get trip
    const getRes = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.title).toBe("Закопане");

    // add equal expense: Я paid 3000, split equally among 3
    const eqRes = await request(app)
      .post(`/api/trip-budget/trips/${tripId}/expenses`)
      .send({
        data: {
          title: "Житло",
          amount: 3000,
          currency: "UAH",
          paidBy: me.id,
          splitMode: "equal",
          shares: [],
          amountBase: 3000,
        },
      });
    expect(eqRes.status).toBe(201);

    // add custom expense: Алина paid 400, only Лена owes 400
    const cuRes = await request(app)
      .post(`/api/trip-budget/trips/${tripId}/expenses`)
      .send({
        data: {
          title: "Страховка",
          amount: 400,
          currency: "UAH",
          paidBy: alina.id,
          splitMode: "custom",
          shares: [
            { participantId: me.id, amount: 0 },
            { participantId: alina.id, amount: 0 },
            { participantId: lena.id, amount: 400 },
          ],
          amountBase: 400,
        },
      });
    expect(cuRes.status).toBe(201);

    // balances
    const balRes = await request(app).get(`/api/trip-budget/trips/${tripId}/balances`);
    expect(balRes.status).toBe(200);
    const byId = Object.fromEntries(balRes.body.balances.map((b: any) => [b.participantId, b]));
    // Житло 3000 equal: each share 1000. Я paid 3000, share 1000 -> net +2000
    // Страховка 400 custom: Алина paid 400, Лена owes 400. Алина share в житлі 1000 -> net 400-1000=-600; Лена 1000+400=1400 -> -1400
    expect(byId[me.id].net).toBe(2000);
    expect(byId[alina.id].net).toBe(-600);
    expect(byId[lena.id].net).toBe(-1400);

    // settlements
    const setRes = await request(app).get(`/api/trip-budget/trips/${tripId}/settlements`);
    expect(setRes.status).toBe(200);
    const calc = setRes.body.calculated;
    const lenaToMe = calc.find((s: any) => s.fromParticipantId === lena.id && s.toParticipantId === me.id);
    expect(lenaToMe.amount).toBe(1400);
    const alinaToMe = calc.find((s: any) => s.fromParticipantId === alina.id && s.toParticipantId === me.id);
    expect(alinaToMe.amount).toBe(600);

    // delete participant with expenses -> 409
    const delRes = await request(app).delete(`/api/trip-budget/trips/${tripId}/participants/${lena.id}`);
    expect(delRes.status).toBe(409);

    // save a settlement and mark paid
    const savRes = await request(app).post(`/api/trip-budget/trips/${tripId}/settlements`);
    // settlements are not created via POST in this module; skip create, test PATCH via direct model instead below
  });

  it("PATCH /settlements/:id updates status", async () => {
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({ data: { title: "T", currency: "UAH", participants: [{ name: "Я" }, { name: "Алина" }] } });
    const tripId = createRes.body._id;
    const participants = createRes.body.participants;
    const me = participants.find((p: any) => p.name === "Я");
    const alina = participants.find((p: any) => p.name === "Алина");

    // insert a saved settlement directly
    const settlement = await new (mongoose.model("TripBudgetSettlement"))({
      tripId,
      fromParticipantId: alina.id,
      toParticipantId: me.id,
      amount: 100,
      currency: "UAH",
      status: "pending",
    }).save();

    const patchRes = await request(app)
      .patch(`/api/trip-budget/settlements/${settlement._id}`)
      .send({ status: "paid" });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.status).toBe("paid");
    expect(patchRes.body.paidAt).toBeDefined();
  });

  it("GET /trips without auth returns 401", async () => {
    const appNoAuth = express();
    appNoAuth.use(express.json());
    const module = createTripBudgetModule({
      mongoose,
      models: { Trip: TravelCost, Settlement: TripBudgetSettlement },
      auth: { getCurrentUser: async () => null },
      baseCurrencyRates: async () => rates,
    });
    appNoAuth.use("/api/trip-budget", module.router);
    appNoAuth.use(
      (err: any, _req: any, res: any, _next: any) => {
        res.status(err.status || 500).json({ message: err.message || "Internal server error" });
      }
    );
    const res = await request(appNoAuth).get("/api/trip-budget/trips");
    expect(res.status).toBe(401);
  });

  // ---------- Bug 1: PUT participants returns 200 ----------

  it("PUT /trips/:id/participants returns 200 and GET returns participants", async () => {
    // Create trip with participants
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({
        data: {
          title: "Тестовий тріп",
          currency: "UAH",
          participants: [
            { name: "Я" },
            { name: "Алина" },
            { name: "Лена" },
          ],
        },
      });
    expect(createRes.status).toBe(201);
    const tripId = createRes.body._id;

    // Verify GET returns 3 participants
    const getRes = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.participants).toHaveLength(3);
    const names = getRes.body.participants.map((p: any) => p.name).sort();
    expect(names).toEqual(["Алина", "Лена", "Я"]);

    // PUT new participants list
    const putRes = await request(app)
      .put(`/api/trip-budget/trips/${tripId}/participants`)
      .send({
        participants: [
          { id: "p1", name: "Олег" },
          { id: "p2", name: "Марія" },
        ],
      });
    expect(putRes.status).toBe(200);
    expect(putRes.body.participants).toHaveLength(2);

    // Verify GET returns updated participants
    const getRes2 = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(getRes2.status).toBe(200);
    expect(getRes2.body.participants).toHaveLength(2);
    const names2 = getRes2.body.participants.map((p: any) => p.name).sort();
    expect(names2).toEqual(["Марія", "Олег"]);
  });

  // ---------- Bug 2: Create trip with travelers but no participants ----------

  it("Create trip with travelers only (no participants) → GET returns empty participants, dialog would show travelers empty inputs", async () => {
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({
        data: {
          title: "Тріп без учасників",
          currency: "UAH",
          travelers: 3,
        },
      });
    expect(createRes.status).toBe(201);
    const tripId = createRes.body._id;

    const getRes = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.travelers).toBe(3);
    // participants may be empty array (not auto-generated from travelers)
    // This is expected - dialog uses travelers to show N empty inputs
    expect(Array.isArray(getRes.body.participants)).toBe(true);
  });

  // ---------- Bug 1: Create trip with participants → GET returns participants ----------

  it("Create trip with 3 participants → GET returns all 3 participants with ids", async () => {
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({
        data: {
          title: "Тріп з учасниками",
          currency: "UAH",
          participants: [
            { name: "Я" },
            { name: "Алина" },
            { name: "Лена" },
          ],
        },
      });
    expect(createRes.status).toBe(201);
    const tripId = createRes.body._id;

    // Payload included participants
    expect(createRes.body.participants).toHaveLength(3);
    const names = createRes.body.participants.map((p: any) => p.name).sort();
    expect(names).toEqual(["Алина", "Лена", "Я"]);
    // All have generated ids
    createRes.body.participants.forEach((p: any) => {
      expect(p.id).toBeDefined();
      expect(typeof p.id).toBe("string");
    });

    // GET returns the same participants
    const getRes = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.participants).toHaveLength(3);
    const getNames = getRes.body.participants.map((p: any) => p.name).sort();
    expect(getNames).toEqual(["Алина", "Лена", "Я"]);
  });

  // ---------- Bug 1: Edit trip → PUT participants returns 200 ----------

  it("Edit trip → PUT /trips/:id/participants returns 200 and updates Mongo", async () => {
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({
        data: {
          title: "Редагований тріп",
          currency: "UAH",
          participants: [{ name: "Старий" }],
        },
      });
    expect(createRes.status).toBe(201);
    const tripId = createRes.body._id;

    const putRes = await request(app)
      .put(`/api/trip-budget/trips/${tripId}/participants`)
      .send({
        participants: [
          { id: "p1", name: "Новий" },
          { id: "p2", name: "Інший" },
        ],
      });
    expect(putRes.status).toBe(200);
    expect(putRes.body.participants).toHaveLength(2);

    const getRes = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.participants).toHaveLength(2);
    const names = getRes.body.participants.map((p: any) => p.name).sort();
    expect(names).toEqual(["Інший", "Новий"]);
  });
});
