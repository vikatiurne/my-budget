import mongoose, { Document, Schema } from "mongoose";

export interface IIncome extends Document {
  title: string;
  price: number;
  budget_id: mongoose.Types.ObjectId;
  user_id?: string;
  source?: string;
  note?: string;
  month?: string;
  date?: Date;
  savings_flow?: "deposit" | "withdrawal" | null;
  createdAt: Date;
}

const IncomeSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    price: { type: Number, required: true },
    budget_id: { type: mongoose.Types.ObjectId, ref: "Budget", required: true },
    user_id: { type: String },
    source: { type: String },
    note: { type: String },
    month: { type: String },
    date: { type: Date },
    savings_flow: {
      type: String,
      enum: ["deposit", "withdrawal", null],
      default: null,
    },
  },
  { timestamps: true }
);

IncomeSchema.index({ budget_id: 1, createdAt: -1, _id: -1 });
IncomeSchema.index({ user_id: 1, month: 1, createdAt: -1 });

const Income = mongoose.model<IIncome>("Income", IncomeSchema);

export default Income;