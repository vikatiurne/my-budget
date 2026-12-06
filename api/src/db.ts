import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

let connectionPromise: Promise<typeof mongoose> | null = null;

export const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const mongoUrl = process.env.MONGODB_URL_PUBLIC;
  if (!mongoUrl) {
    throw new Error("MONGODB_URL_PUBLIC is required");
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(mongoUrl).then(
      (connection) => {
        console.log("DB connect successfully!");
        return connection;
      },
      (error: unknown) => {
        connectionPromise = null;
        throw error;
      }
    );
  }

  try {
    await connectionPromise;
  } finally {
    connectionPromise = null;
  }
};
