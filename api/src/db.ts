import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

export const connectDB = async () => {
  const mongoUrl = process.env.MONGODB_URL_PUBLIC;
  if (!mongoUrl) {
    throw new Error("MONGODB_URL_PUBLIC is required");
  }

  await mongoose.connect(mongoUrl);
  console.log("DB connect successfully!");
};
