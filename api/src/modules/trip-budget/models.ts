import mongoose from "mongoose";
import type { SettlementStatus } from "./types";

const schema = new mongoose.Schema(
  {
    tripId: { type: String, required: true, index: true },
    fromParticipantId: { type: String, required: true },
    toParticipantId: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "paid", "cancelled"] as SettlementStatus[],
      default: "pending",
    },
    paidAt: { type: Date },
  },
  { timestamps: true, collection: "trip_budget_settlements" }
);

schema.index({ tripId: 1, status: 1 });

export function ensureSettlementModel(mongooseInstance: typeof mongoose) {
  try {
    return mongooseInstance.model("TripBudgetSettlement");
  } catch {
    return mongooseInstance.model<mongoose.Document>("TripBudgetSettlement", schema);
  }
}
