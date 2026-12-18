import express from "express";
import type { Express } from "express";
import type Mongoose from "mongoose";
import { ZodIssue } from "zod";
import * as calc from "./lib/calc";
import {
  validateTripInput,
  validateExpenseInput,
  validateSettlementInput,
  validateSettlementUpdate,
} from "./lib/validation";
import {
  internalTripToTravelCost,
  travelCostToBalancesInput,
} from "./adapters";
import type {
  Balance,
  CalculatedSettlement,
  Expense,
  Participant,
  Settlement,
  TripInput,
} from "./types";

export interface TripBudgetDeps {
  mongoose: typeof Mongoose;
  models?: { Trip?: any; Expense?: any; Settlement?: any };
  auth?: { getCurrentUser: (req: any) => Promise<{ id: string } | null> };
  baseCurrencyRates?: (req: any) => Promise<Record<string, number>>;
}

export interface TripBudgetModule {
  router: express.Router;
  client: ReturnType<typeof createClient>;
  calc: typeof calc;
}

function AppError(message: string, status: number): Error & { status: number } {
  return Object.assign(new Error(message), { status });
}

const requireUserId = async (
  deps: TripBudgetDeps,
  req: any
): Promise<string> => {
  const user = await deps.auth?.getCurrentUser?.(req);
  if (!user?.id) {
    throw AppError("Authentication required", 401);
  }
  return user.id;
};

const ensureTripModel = (deps: TripBudgetDeps): any => {
  if (deps.models?.Trip) return deps.models.Trip;
  throw AppError("Trip model is required", 500);
};

const ensureSettlementModel = (deps: TripBudgetDeps): any => {
  if (deps.models?.Settlement) return deps.models.Settlement;
  return ensureSettlementModelMongoose(deps.mongoose);
};

function ensureSettlementModelMongoose(mongoose: typeof Mongoose): any {
  try {
    return mongoose.model("TripBudgetSettlement");
  } catch {
    const schema = new mongoose.Schema(
      {
        tripId: { type: String, required: true, index: true },
        fromParticipantId: { type: String, required: true },
        toParticipantId: { type: String, required: true },
        amount: { type: Number, required: true },
        currency: { type: String, required: true },
        status: {
          type: String,
          enum: ["pending", "paid", "cancelled"],
          default: "pending",
        },
        paidAt: { type: Date },
      },
      { timestamps: true, collection: "trip_budget_settlements" }
    );
    schema.index({ tripId: 1, status: 1 });
    return mongoose.model("TripBudgetSettlement", schema);
  }
};

const getBody = (req: any): any => req.body?.data ?? req.body;

const ratesFor = async (deps: TripBudgetDeps, req: any): Promise<Record<string, number>> => {
  if (deps.baseCurrencyRates) {
    try {
      return (await deps.baseCurrencyRates(req)) ?? {};
    } catch {
      return {};
    }
  }
  return {};
};

const toParticipantDoc = (p: Participant) => ({ id: p.id, name: p.name });

const generateId = (): string => {
  const { randomUUID } = require("crypto");
  return randomUUID();
};

const ensureParticipantId = (p: Participant): Participant =>
  p.id ? p : { ...p, id: generateId() };

const findExpenseTrip = async (
  TripModel: any,
  userId: string,
  expenseId: string
): Promise<{ trip: any; index: number } | null> => {
  const trip = await TripModel.findOne({
    "expenses.id": expenseId,
    user_id: userId,
  });
  if (!trip) return null;
  const expenses: any[] = trip.expenses ?? [];
  const index = expenses.findIndex((e: any) => e.id === expenseId);
  if (index < 0) return null;
  return { trip, index };
};

export function createTripBudgetModule(deps: TripBudgetDeps): TripBudgetModule {
  const router = express.Router();

  router.use(express.json());

  // ---------- Rates (NBU proxy) ----------

  router.get("/rates", async (_req, res, next) => {
    try {
      const NBU_URL = "https://bank.gov.ua/NBU_Exchange/exchange?json";
      const WANTED = ["EUR", "USD", "PLN"];
      const nbuRes = await fetch(NBU_URL, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (!nbuRes.ok) {
        throw new Error(`NBU responded with ${nbuRes.status}`);
      }
      const payload = await nbuRes.json();
      if (!Array.isArray(payload)) {
        throw new Error("Unexpected NBU payload");
      }
      const rates: Record<string, number> = { UAH: 1 };
      for (const row of payload) {
        const code = row?.CurrencyCodeL;
        if (typeof code !== "string" || !WANTED.includes(code)) continue;
        const amount = Number(row.Amount);
        const units = Number(row.Units);
        if (!Number.isFinite(amount) || amount <= 0) continue;
        const perUnit = amount / (Number.isFinite(units) && units > 0 ? units : 1);
        rates[code] = Number(perUnit.toFixed(4));
      }
      res.status(200).json({ rates, source: "NBU", fetchedAt: new Date().toISOString() });
    } catch (error) {
      next(error);
    }
  });

  // ---------- Trips ----------

  router.get("/trips", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const filter: any = { user_id: userId };
      if (req.query.status) filter.status = req.query.status;
      const trips = await TripModel.find(filter).sort({ _id: -1 });
      res.json(trips);
    } catch (error) {
      next(error);
    }
  });

  router.post("/trips", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const body = getBody(req);
      if (!body.id) body.id = generateId();
      if (Array.isArray(body.participants)) {
        body.participants = body.participants.map(ensureParticipantId);
      }
      const input = validateTripInput(body);
      if (!input.success) {
        throw AppError(input.error.issues.map((e: ZodIssue) => e.message).join(", "), 400);
      }
      const payload = internalTripToTravelCost(input.data, userId);
      const trip = new TripModel(payload);
      await trip.save();
      res.status(201).json(trip);
    } catch (error) {
      next(error);
    }
  });

  router.get("/trips/:id", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const rates = await ratesFor(deps, req);
      let balances: Balance[] = [];
      let settlements: CalculatedSettlement[] = [];
      try {
        const balancesInput = travelCostToBalancesInput(
          trip,
          rates,
          trip.currency ?? "UAH"
        );
        balances = adaptBalances(calc.computeBalances(balancesInput));
        settlements = calc.computeSettlements(balances);
      } catch (error) {
        // Legacy trip data (expenses missing paidBy/amountBase/shares or a
        // payer that is no longer a participant) cannot be balanced. Return the
        // trip with empty balances instead of 500-ing the settlements page.
        console.error(
          "[trip-budget] failed to compute balances for trip",
          req.params.id,
          error
        );
      }
      res.json({ ...trip.toObject(), balances, settlements });
    } catch (error) {
      next(error);
    }
  });

  router.patch("/trips/:id", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const body = getBody(req);
      const update: any = {};
      if (typeof body.title === "string") update.title = body.title;
      if (typeof body.currency === "string") update.currency = body.currency;
      if (typeof body.status === "string") update.status = body.status;
      if (body.travelers !== undefined) update.travelers = body.travelers;
      if (body.days !== undefined) update.days = body.days;
      if (Array.isArray(body.participants)) {
        update.participants = body.participants.map(ensureParticipantId).map(toParticipantDoc);
      }
      const updated = await TripModel.findOneAndUpdate(
        { _id: req.params.id, user_id: userId },
        { $set: update },
        { new: true, runValidators: true }
      );
      res.json(updated);
    } catch (error) {
      next(error);
    }
  });

  // ---------- Participants ----------

  router.put("/trips/:id/participants", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const body = getBody(req);
      if (!Array.isArray(body.participants)) {
        throw AppError("participants list is required", 400);
      }
      const participants = body.participants.map(ensureParticipantId).map(toParticipantDoc);
      trip.participants = participants;
      await trip.save();
      res.json({ participants });
    } catch (error) {
      next(error);
    }
  });

  router.post("/trips/:id/participants", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const body = getBody(req);
      const name = typeof body.name === "string" ? body.name.trim() : "";
      const participant = toParticipantDoc(ensureParticipantId({ id: generateId(), name }));
      trip.participants = [...(trip.participants ?? []), participant];
      await trip.save();
      res.status(201).json({ participant });
    } catch (error) {
      next(error);
    }
  });

  router.delete("/trips/:id/participants/:pid", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const pid = req.params.pid;
      const expenses: any[] = trip.expenses ?? [];
      const hasExpense = expenses.some(
        (e) => e.paidBy === pid || (e.shares ?? []).some((s: any) => s.participantId === pid)
      );
      if (hasExpense) {
        throw AppError("Cannot remove participant with expenses", 409);
      }
      trip.participants = (trip.participants ?? []).filter((p: any) => p.id !== pid);
      await trip.save();
      res.json({ participants: trip.participants });
    } catch (error) {
      next(error);
    }
  });

  // ---------- Expenses ----------

  router.get("/trips/:id/expenses", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      res.json(trip.expenses ?? []);
    } catch (error) {
      next(error);
    }
  });

  router.post("/trips/:id/expenses", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const participants: Participant[] = (trip.participants ?? []).map((p: any) => ({
        id: p.id,
        name: p.name,
      }));
      if (participants.length === 0) {
        throw AppError("Trip has no participants", 400);
      }
      const input = getBody(req);
      if (!input.id) input.id = generateId();
      const parsed = validateExpenseInput(input);
      if (!parsed.success) {
        throw AppError(
          parsed.error.issues.map((e: ZodIssue) => e.message).join(", "),
          400
        );
      }
      const rates = await ratesFor(deps, req);
      const baseCurrency = trip.currency ?? "UAH";
      const amountBase = calc.convertToBase(
        parsed.data.amount,
        parsed.data.currency,
        baseCurrency,
        rates
      );
      let shares = parsed.data.shares;
      if (parsed.data.splitMode === "equal") {
        shares = calc.buildEqualShares(participants, amountBase);
      } else if (parsed.data.splitMode === "individual") {
        shares = participants.map((p) => ({
          participantId: p.id,
          amount: p.id === parsed.data.paidBy ? amountBase : 0,
        }));
      } else {
        const validation = calc.validateCustomShares(shares, participants, amountBase);
        if (!validation.valid) {
          throw AppError(validation.error ?? "Invalid shares", 400);
        }
      }
      const expense: any = {
        id: parsed.data.id,
        title: parsed.data.title,
        category: "other",
        amount: parsed.data.amount,
        currency: parsed.data.currency,
        split_type: parsed.data.splitMode,
        splitMode: parsed.data.splitMode,
        shares,
        amountBase,
        paidBy: parsed.data.paidBy,
        created_by: "owner",
        is_published: true,
        is_deleted: false,
        delete_published: false,
        created_at: new Date(),
      };
      trip.expenses = [...(trip.expenses ?? []), expense];
      await trip.save();
      res.status(201).json(trip);
    } catch (error) {
      next(error);
    }
  });

  router.patch("/expenses/:id", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const found = await findExpenseTrip(TripModel, userId, req.params.id);
      if (!found) {
        throw AppError("Витрату не знайдено", 404);
      }
      const { trip, index } = found;
      const participants: Participant[] = (trip.participants ?? []).map((p: any) => ({
        id: p.id,
        name: p.name,
      }));
      const input = getBody(req);
      if (!input.id) input.id = generateId();
      const parsed = validateExpenseInput(input);
      if (!parsed.success) {
        throw AppError(
          parsed.error.issues.map((e: ZodIssue) => e.message).join(", "),
          400
        );
      }
      const rates = await ratesFor(deps, req);
      const baseCurrency = trip.currency ?? "UAH";
      const amountBase = calc.convertToBase(
        parsed.data.amount,
        parsed.data.currency,
        baseCurrency,
        rates
      );
      let shares = parsed.data.shares;
      if (parsed.data.splitMode === "equal") {
        shares = calc.buildEqualShares(participants, amountBase);
      } else if (parsed.data.splitMode === "individual") {
        shares = participants.map((p) => ({
          participantId: p.id,
          amount: p.id === parsed.data.paidBy ? amountBase : 0,
        }));
      } else {
        const validation = calc.validateCustomShares(shares, participants, amountBase);
        if (!validation.valid) {
          throw AppError(validation.error ?? "Invalid shares", 400);
        }
      }
      const previous = trip.expenses![index];
      const updated: any = {
        id: previous.id,
        title: parsed.data.title,
        category: "other",
        amount: parsed.data.amount,
        currency: parsed.data.currency,
        split_type: parsed.data.splitMode,
        splitMode: parsed.data.splitMode,
        shares,
        amountBase,
        paidBy: parsed.data.paidBy,
        created_by: previous.created_by ?? "owner",
        guest_id: previous.guest_id,
        guest_name: previous.guest_name,
        is_published: previous.is_published,
        is_deleted: previous.is_deleted,
        delete_published: previous.delete_published,
        created_at: previous.created_at,
      };
      trip.expenses![index] = updated;
      await trip.save();
      res.json(trip);
    } catch (error) {
      next(error);
    }
  });

  router.delete("/expenses/:id", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const found = await findExpenseTrip(TripModel, userId, req.params.id);
      if (!found) {
        throw AppError("Витрату не знайдено", 404);
      }
      const { trip } = found;
      trip.expenses = (trip.expenses ?? []).filter((e: any) => e.id !== req.params.id);
      await trip.save();
      res.json(trip);
    } catch (error) {
      next(error);
    }
  });

  // ---------- Balances ----------

  router.get("/trips/:id/balances", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const rates = await ratesFor(deps, req);
      const { balances } = computeBalancesSafe(trip, rates);
      res.json({
        tripId: String(trip._id),
        currency: trip.currency ?? "UAH",
        balances,
      });
    } catch (error) {
      next(error);
    }
  });

  // ---------- Settlements ----------

  router.get("/trips/:id/settlements", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const SettlementModel = ensureSettlementModel(deps);
      const trip = await TripModel.findOne({ _id: req.params.id, user_id: userId });
      if (!trip) {
        throw AppError("Подорож не знайдена", 404);
      }
      const rates = await ratesFor(deps, req);
      const { balances: baseBalances, error: balancesError } =
        computeBalancesSafe(trip, rates);
      const saved = await SettlementModel.find({ tripId: String(trip._id) }).sort({ createdAt: -1 });
      const savedObjs = saved.map((s: any) => s.toObject());
      // Apply paid settlements to reduce outstanding net balances.
      const paidSettlements = savedObjs
        .filter((s: any) => s.status === "paid")
        .map((s: any) => ({
          fromParticipantId: s.fromParticipantId,
          toParticipantId: s.toParticipantId,
          amount: s.amount,
        }));
      const balances =
        paidSettlements.length > 0 && !balancesError
          ? calc.applyPaidSettlements(baseBalances, paidSettlements)
          : baseBalances;
      const calculated = balancesError ? [] : calc.computeSettlements(balances);
      res.json({
        tripId: String(trip._id),
        currency: trip.currency ?? "UAH",
        balances,
        calculated,
        saved: savedObjs,
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch("/settlements/:id", async (req, res, next) => {
    try {
      const userId = await requireUserId(deps, req);
      const TripModel = ensureTripModel(deps);
      const SettlementModel = ensureSettlementModel(deps);
      const parsed = validateSettlementUpdate(getBody(req));
      if (!parsed.success) {
        throw AppError(parsed.error.issues.map((e: ZodIssue) => e.message).join(", "), 400);      }
      const settlement = await SettlementModel.findById(req.params.id);
      if (!settlement) {
        throw AppError("Settlement not found", 404);
      }
      const trip = await TripModel.findOne({ _id: settlement.tripId, user_id: userId });
      if (!trip) {
        throw AppError("Forbidden", 403);
      }
      settlement.status = parsed.data.status;
      if (parsed.data.status === "paid") settlement.paidAt = new Date();
      await settlement.save();
      res.json(settlement);
    } catch (error) {
      next(error);
    }
  });

  return { router, client: createClient(process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5001"), calc };
}

function adaptBalances(balances: Balance[]): Balance[] {
  return balances;
}

/**
 * Computes balances for a trip, degrading gracefully on legacy data
 * (expenses missing paidBy/amountBase/shares or a payer that is no longer a
 * participant) instead of throwing a 500.
 */
function computeBalancesSafe(
  trip: any,
  rates: Record<string, number>
): { balances: Balance[]; error?: Error } {
  try {
    const balancesInput = travelCostToBalancesInput(
      trip,
      rates,
      trip.currency ?? "UAH"
    );
    return { balances: adaptBalances(calc.computeBalances(balancesInput)) };
  } catch (error) {
    console.error(
      "[trip-budget] failed to compute balances for trip",
      trip._id,
      error
    );
    return { balances: [], error: error as Error };
  }
}

// ---------- Client ----------

export function createClient(baseUrl: string) {
  const origin = baseUrl.replace(/\/$/, "");

  async function request(path: string, init: RequestInit = {}): Promise<any> {
    const res = await fetch(`${origin}${path}`, {
      headers: { "Content-Type": "application/json", ...init.headers },
      ...init,
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      throw Object.assign(new Error(body.message || `Request failed ${res.status}`), { status: res.status });
    }
    if (res.status === 204) return null;
    return res.json();
  }

  return {
    baseUrl: origin,
    listTrips: (params?: { status?: string }) => {
      const qs = params ? `?${new URLSearchParams(params as Record<string, string>).toString()}` : "";
      return request(`/api/trip-budget/trips${qs}`);
    },
    getTrip: (id: string) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}`),
    createTrip: (data: TripInput) => request("/api/trip-budget/trips", { method: "POST", body: JSON.stringify({ data }) }),
    updateTrip: (id: string, data: Partial<TripInput>) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ data }) }),
    putParticipants: (id: string, participants: Participant[]) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/participants`, { method: "PUT", body: JSON.stringify({ participants }) }),
    addParticipant: (id: string, name: string) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/participants`, { method: "POST", body: JSON.stringify({ name }) }),
    removeParticipant: (id: string, pid: string) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/participants/${encodeURIComponent(pid)}`, { method: "DELETE" }),
    listExpenses: (id: string) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/expenses`),
    createExpense: (id: string, data: Expense) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/expenses`, { method: "POST", body: JSON.stringify({ data }) }),
    updateExpense: (id: string, data: Expense) => request(`/api/trip-budget/expenses/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ data }) }),
    deleteExpense: (id: string) => request(`/api/trip-budget/expenses/${encodeURIComponent(id)}`, { method: "DELETE" }),
    getBalances: (id: string) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/balances`),
    getSettlements: (id: string) => request(`/api/trip-budget/trips/${encodeURIComponent(id)}/settlements`),
    markSettlement: (id: string, status: Settlement["status"]) => request(`/api/trip-budget/settlements/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ status }) }),
  };
}

export function mount(app: Express, deps: TripBudgetDeps): TripBudgetModule {
  const module = createTripBudgetModule(deps);
  app.use("/api/trip-budget", module.router);
  return module;
}
