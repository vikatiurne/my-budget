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

describe("settlements page 500 regression (legacy trip data)", () => {
  it("legacy trip with expense missing paidBy -> 200 with empty balances", async () => {
    const trip = await new TravelCost({
      _id: new mongoose.Types.ObjectId(),
      title: "Legacy trip",
      user_id: userId,
      currency: "UAH",
      total: 0,
      participants: [{ id: "p1", name: "Я" }, { id: "p2", name: "Алина" }],
      expenses: [
        {
          id: "e1",
          title: "Стара витрата",
          amount: 100,
          currency: "UAH",
          // no paidBy, no amountBase, no shares - old format
        },
      ],
    }).save();

    const res = await request(app).get(`/api/trip-budget/trips/${trip._id}`);
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Legacy trip");
    expect(res.body.balances).toEqual([]);
    expect(res.body.settlements).toEqual([]);
  });

  it("legacy trip with payer not in participants -> 200 with empty balances", async () => {
    const trip = await new TravelCost({
      _id: new mongoose.Types.ObjectId(),
      title: "Legacy trip 2",
      user_id: userId,
      currency: "UAH",
      total: 0,
      participants: [{ id: "p1", name: "Я" }],
      expenses: [
        {
          id: "e1",
          title: "Витрата",
          amount: 100,
          currency: "UAH",
          paidBy: "unknown-payer",
          amountBase: 100,
          shares: [{ participantId: "p1", amount: 100 }],
        },
      ],
    }).save();

    const res = await request(app).get(`/api/trip-budget/trips/${trip._id}`);
    expect(res.status).toBe(200);
    expect(res.body.balances).toEqual([]);
    expect(res.body.settlements).toEqual([]);
  });

  it("valid trip -> 200 with computed balances and settlements", async () => {
    const createRes = await request(app)
      .post("/api/trip-budget/trips")
      .send({
        data: {
          title: "Valid trip",
          currency: "UAH",
          participants: [{ name: "Я" }, { name: "Алина" }],
        },
      });
    const tripId = createRes.body._id;
    const payer = createRes.body.participants[0].id;
    await request(app)
      .post(`/api/trip-budget/trips/${tripId}/expenses`)
      .send({
        data: {
          title: "Житло",
          amount: 3000,
          currency: "UAH",
          paidBy: payer,
          splitMode: "equal",
          shares: [],
          amountBase: 3000,
        },
      });
    const res = await request(app).get(`/api/trip-budget/trips/${tripId}`);
    expect(res.status).toBe(200);
    expect(res.body.balances).toHaveLength(2);
    expect(res.body.settlements).toHaveLength(1);
  });
});
