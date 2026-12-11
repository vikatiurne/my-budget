import mongoose, { Document, Schema } from "mongoose";

export interface IDate {
  mounth: string;
  year: string;
}

export interface IObligatoryExpense {
  name: string;
  amount: number;
}

export interface IBudget extends Document {
  name: string;
  budget: number;
  month?: string;
  income?: number;
  monthly_income?: number;
  obligatory_expenses?: IObligatoryExpense[];
  fixed_expenses?: number;
  savings_goal?: number;
  travel_goal?: number;
  free_pool?: number;
  daily_limit?: number;
  user_id: mongoose.Types.ObjectId;
  date: IDate;
  createdAt: string;
}

const BudgetSchema: Schema = new Schema(
  {
    name: { type: String, required: true },
    budget: { type: Number, required: true },
    month: { type: String },
    income: { type: Number, default: 0 },
    monthly_income: { type: Number, default: 0 },
    obligatory_expenses: {
      type: [
        new Schema(
          {
            name: { type: String, required: true },
            amount: { type: Number, required: true },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    fixed_expenses: { type: Number, default: 0 },
    savings_goal: { type: Number, default: 0 },
    travel_goal: { type: Number, default: 0 },
    free_pool: { type: Number, default: 0 },
    daily_limit: { type: Number, default: 0 },
    user_id: { type: mongoose.Types.ObjectId, ref: "User", required: true },
    date: { type: { mounth: String, year: String }, required: true },
  },
  { timestamps: true }
);

BudgetSchema.index({ user_id: 1, name: 1 }, { unique: true });

const Budget = mongoose.model<IBudget>("Budget", BudgetSchema);

export default Budget;
