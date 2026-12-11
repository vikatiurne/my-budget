import mongoose, { Document, Schema } from "mongoose";

export interface ITravelExpense {
  id?: string;
  title: string;
  category: string;
  amount: number;
  quantity?: number;
  is_daily?: boolean;
  days_count?: number;
  currency: string;
  split_type?: string;
}

export type TravelStatus = "dream" | "planned" | "completed";

export interface ITravelCosts extends Document {
  title: string;
  budget_id?: mongoose.Types.ObjectId;
  user_id: string;
  travelers?: number;
  days?: number;
  currency?: string;
  total_amount?: number;
  personal_total?: number;
  expenses?: ITravelExpense[];
  status?: TravelStatus;
  planned_month?: string;
  pending_amount?: number;
  linked_budget_id?: string;
  accommodationCost: number;
  transportCost: number;
  greencardCost: number;
  healthInsuranceCost: number;
  roadTaxCost: number;
  sightseeingCost: number;
  foodCost: number;
  activitiesCost: number;
  extra: number;
  total: number;
}

const TravelCostSchema: Schema = new Schema<ITravelCosts>({
  title: { type: String, required: true },
  budget_id: { type: mongoose.Types.ObjectId },
  user_id: { type: String, required: true },
  travelers: { type: Number },
  days: { type: Number },
  currency: { type: String },
  total_amount: { type: Number },
  personal_total: { type: Number },
  expenses: [
    {
      id: { type: String },
      title: { type: String },
      category: { type: String },
      amount: { type: Number },
      quantity: { type: Number },
      is_daily: { type: Boolean },
      days_count: { type: Number },
      currency: { type: String },
      split_type: { type: String },
    },
  ],
  status: { type: String, enum: ["dream", "planned", "completed"], default: "dream" },
  planned_month: { type: String },
  pending_amount: { type: Number },
  linked_budget_id: { type: String },
  accommodationCost: { type: Number },
  transportCost: { type: Number },
  greencardCost: { type: Number },
  healthInsuranceCost: { type: Number },
  roadTaxCost: { type: Number },
  sightseeingCost: { type: Number },
  foodCost: { type: Number },
  activitiesCost: { type: Number },
  extra: { type: Number },
  total: { type: Number, required: true },
});

TravelCostSchema.index({ user_id: 1, title: 1 });

const TravelCost = mongoose.model<ITravelCosts>("travelcost", TravelCostSchema);

export default TravelCost;
