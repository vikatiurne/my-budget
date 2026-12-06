import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDB } from "./db";
import router from "./routers";
import { errorHandler } from "./error";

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
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Autorization"],
  })
);

app.use(express.json());

app.get("/health", (_req, res) => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;
  res.status(isDatabaseConnected ? 200 : 503).json({
    status: isDatabaseConnected ? "ok" : "unavailable",
  });
});

app.use("/api", router);

app.use(errorHandler);

const start = async () => {
  await connectDB();

  const port = Number(process.env.PORT ?? 5001);
  app.listen(port, "0.0.0.0", () => {
    console.log(`Server started on PORT: ${port}`);
  });
};

start().catch((error: unknown) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
