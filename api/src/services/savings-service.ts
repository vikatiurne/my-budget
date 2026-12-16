import Budget from "../models/Budget";
import Income from "../models/Incomes";
import SavingsWallet from "../models/SavingsWallet";

export type SavingsDepositType = "add" | "set";

export interface SavingsOperationResult {
  balance: number;
}

const httpError = (message: string, status: number): Error & { status: number } =>
  Object.assign(new Error(message), { status });

function normalizeAmount(value: unknown): number {
  const amount = typeof value === "number" ? value : Number(value ?? 0);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw httpError("Amount must be greater than zero", 400);
  }
  return Math.round(amount);
}

function monthFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function resolveBudgetName(month: string): string {
  const [year, mounth] = month.split("-");
  return `monthly budget:${Number(mounth)}_${year}`;
}

class SavingsService {
  getWallet = async (userId: string): Promise<SavingsOperationResult> => {
    const wallet = await SavingsWallet.findOne({ user_id: userId });
    return { balance: wallet?.balance ?? 0 };
  };

  deposit = async (
    userId: string,
    amountValue: unknown,
    type: SavingsDepositType
  ): Promise<SavingsOperationResult> => {
    const amount = normalizeAmount(amountValue);

    if (type !== "add" && type !== "set") {
      throw httpError("Invalid deposit type", 400);
    }

    const update =
      type === "add" ? { $inc: { balance: amount } } : { $set: { balance: amount } };

    const wallet = await SavingsWallet.findOneAndUpdate(
      { user_id: userId },
      update,
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return { balance: wallet?.balance ?? 0 };
  };

  withdraw = async (
    userId: string,
    amountValue: unknown,
    month?: string
  ): Promise<SavingsOperationResult> => {
    const amount = normalizeAmount(amountValue);
    const resolvedMonth = month?.trim() || monthFromDate(new Date());

    const budget = await Budget.findOne({
      user_id: userId,
      name: resolveBudgetName(resolvedMonth),
    });

    if (!budget) throw httpError("Budget not found", 404);

    const wallet = await SavingsWallet.findOneAndUpdate(
      { user_id: userId, balance: { $gte: amount } },
      { $inc: { balance: -amount } },
      { new: true }
    );

    if (!wallet) {
      const existing = await SavingsWallet.findOne({ user_id: userId });
      if (!existing || existing.balance < amount) {
        throw httpError("Insufficient savings balance", 400);
      }
      throw httpError("Could not withdraw savings", 409);
    }

    try {
      await Income.create({
        title: "Із заощаджень",
        price: amount,
        budget_id: budget._id,
        user_id: userId,
        source: "Заощадження",
        note: "",
        month: resolvedMonth,
        date: new Date(),
        savings_flow: "withdrawal",
      });
    } catch (error) {
      await SavingsWallet.updateOne(
        { user_id: userId },
        { $inc: { balance: amount } }
      );
      throw error;
    }

    return { balance: wallet.balance };
  };
}

export default new SavingsService();
