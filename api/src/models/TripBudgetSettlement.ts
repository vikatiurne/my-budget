import mongoose, { Document, Schema } from "mongoose";

export type SettlementStatus = "pending" | "paid" | "cancelled";

export interface ITripBudgetSettlement extends Document {
  tripId: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency: string;
  status: SettlementStatus;
  paidAt?: Date;
  createdAt: Date;
}

const TripBudgetSettlementSchema = new Schema(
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

TripBudgetSettlementSchema.index({ tripId: 1, status: 1 });

const TripBudgetSettlement = mongoose.model<ITripBudgetSettlement>(
  "TripBudgetSettlement",
  TripBudgetSettlementSchema
);

export default TripBudgetSettlement;
