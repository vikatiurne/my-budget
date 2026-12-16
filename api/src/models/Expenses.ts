import mongoose, { Document, Schema } from "mongoose";

export interface IExpense extends Document {
  title: string;
  price: number;
  budget_id: mongoose.Types.ObjectId;
  travel_id?: string;
  createdAt: Date;
}

const ExpenseSchema: Schema = new Schema(
  {
    title: { type: String, required: true },
    price: { type: Number, required: true },
    budget_id: { type: mongoose.Types.ObjectId, ref: "Budget", required: true },
    travel_id: { type: String },
  },
  { timestamps: true }
);

ExpenseSchema.index({ budget_id: 1, createdAt: -1, _id: -1 });

const Expense = mongoose.model<IExpense>("Expense", ExpenseSchema);

export default Expense;
