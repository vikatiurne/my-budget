import mongoose, { Document, Schema } from "mongoose";

export type TravelExpenseAuthor = "owner" | "guest";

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
  splitMode?: "equal" | "custom" | "individual";
  shares?: { participantId: string; amount: number }[];
  amountBase?: number;
  paidBy?: string;
  created_by?: TravelExpenseAuthor;
  guest_id?: string;
  guest_name?: string;
  is_published?: boolean;
  is_deleted?: boolean;
  delete_published?: boolean;
  created_at?: Date;
}

export type TravelStatus = "dream" | "planned" | "completed";

export type TravelShareAccess = "summary" | "shared" | "full";

export interface ITravelSharedLink {
  token: string;
  access: TravelShareAccess;
  allow_add_expenses: boolean;
  expires_at?: Date | null;
  created_at?: Date;
}

export interface ITravelCosts extends Document {
  title: string;
  budget_id?: mongoose.Types.ObjectId;
  user_id: string;
  travelers?: number;
  days?: number;
  currency?: string;
  total_amount?: number;
  personal_total?: number;
  participants?: { id: string; name: string }[];
  expenses?: ITravelExpense[];
  shared_links?: ITravelSharedLink[];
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
      splitMode: { type: String, enum: ["equal", "custom", "individual"] },
      shares: [
        {
          participantId: { type: String },
          amount: { type: Number },
        },
      ],
      amountBase: { type: Number },
      paidBy: { type: String },
      created_by: {
        type: String,
        enum: ["owner", "guest"],
        default: "owner",
      },
      guest_id: { type: String },
      guest_name: { type: String },
      is_published: { type: Boolean },
      is_deleted: { type: Boolean },
      delete_published: { type: Boolean },
      created_at: { type: Date },
    },
  ],
  participants: [
    {
      id: { type: String, required: true },
      name: { type: String, required: true },
    },
  ],
  shared_links: [
    {
      _id: false,
      token: { type: String, required: true },
      access: {
        type: String,
        enum: ["summary", "shared", "full"],
        required: true,
      },
      allow_add_expenses: { type: Boolean, default: false },
      expires_at: { type: Date, default: null },
      created_at: { type: Date, default: Date.now },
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
TravelCostSchema.index({ "shared_links.token": 1 });

const TravelCost = mongoose.model<ITravelCosts>("travelcost", TravelCostSchema);

export default TravelCost;
