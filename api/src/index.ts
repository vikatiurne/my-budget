import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./db";
import router from "./routers";
import { errorHandler } from "./error";
import requireSameOrigin from "./middleware/require-same-origin";
import { mount } from "./modules/trip-budget";
import TravelCost from "./models/TravelCost";
import TripBudgetSettlement from "./models/TripBudgetSettlement";
import { getSessionToken, findSession } from "./services/session-service";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: [
      process.env.CLIENT_URL_LOCAL!,
      process.env.CLIENT_URL_PUBLIC!,
      process.env.CLIENT_URL_LOCAL_EN!,
      process.env.CLIENT_URL_LOCAL_UK!,
      process.env.CLIENT_URL_PUBLIC_EN!,
      process.env.CLIENT_URL_PUBLIC_UK!,
    ],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Guest-Id"],
    exposedHeaders: ["X-Has-More"],
  })
);

app.use(express.json());

app.use((_req, _res, next) => {
  connectDB().then(
    () => next(),
    (error: unknown) => next(error)
  );
});

app.get("/health", (_req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;
  res.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? "ok" : "unavailable",
  });
});

app.use("/api", requireSameOrigin, router);

export const tripBudgetModule = mount(app, {
  mongoose,
  models: { Trip: TravelCost, Settlement: TripBudgetSettlement },
  auth: {
    getCurrentUser: async (req) => {
      const token = getSessionToken(req);
      if (!token) return null;
      const session = await findSession(token);
      return session ? { id: session.user_id.toString() } : null;
    },
  },
  baseCurrencyRates: async (_req) => {
    const NBU_URL = "https://bank.gov.ua/NBU_Exchange/exchange?json";
    const WANTED = ["EUR", "USD", "PLN"];
    const rates: Record<string, number> = { UAH: 1 };
    try {
      const res = await fetch(NBU_URL, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const payload = await res.json();
        if (Array.isArray(payload)) {
          for (const row of payload) {
            const code = row?.CurrencyCodeL;
            if (typeof code !== "string" || !WANTED.includes(code)) continue;
            const amount = Number(row.Amount);
            const units = Number(row.Units);
            if (!Number.isFinite(amount) || amount <= 0) continue;
            const perUnit =
              amount / (Number.isFinite(units) && units > 0 ? units : 1);
            rates[code] = Number(perUnit.toFixed(4));
          }
        }
      }
    } catch {
      // keep defaults if NBU is unavailable
    }
    return rates;
  },
});

app.use(errorHandler);

export default app;
