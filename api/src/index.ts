import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./db";
import router from "./routers";
import { errorHandler } from "./error";
import requireSameOrigin from "./middleware/require-same-origin";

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

app.use(errorHandler);

export default app;
