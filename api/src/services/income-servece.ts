import Income, { IIncome } from "../models/Incomes";
import Budget from "../models/Budget";

const notFound = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 404 });

type IncomePayload = {
  title?: string;
  price?: number;
  amount?: number;
  budget_id?: string;
  source?: string;
  note?: string;
  date?: string | Date;
  month?: string;
};

function normalizeAmount(data: IncomePayload): number {
  const value = data.amount ?? data.price;
  return typeof value === "number" ? value : Number(value ?? 0);
}

function normalizeTitle(data: IncomePayload): string {
  if (data.title && data.title.trim()) return data.title.trim();
  if (data.source && data.note) return `${data.source} (${data.note})`;
  if (data.source) return data.source;
  if (data.note) return data.note;
  return "Дохід";
}

function monthFromDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function resolveBudgetName(month: string): string {
  const [year, mounth] = month.split("-");
  return `monthly budget:${Number(mounth)}_${year}`;
}

class IncomeService {
  getIncomes = async (
    budgetId: string,
    userId: string
  ): Promise<IIncome[] | null | undefined> => {
    try {
      const budget = await Budget.findOne({ _id: budgetId, user_id: userId });
      if (!budget) throw notFound("Budget not found");
      const incomes = await Income.find({ budget_id: budgetId }).sort({
        createdAt: -1,
        _id: -1,
      });
      return incomes;
    } catch (error: unknown) {
      throw error;
    }
  };

  getIncomesByMonth = async (
    month: string,
    userId: string
  ): Promise<IIncome[]> => {
    const budget = await Budget.findOne({
      user_id: userId,
      name: resolveBudgetName(month),
    });

    if (!budget) {
      return Income.find({ user_id: userId, month }).sort({
        createdAt: -1,
        _id: -1,
      });
    }

    const incomes = await Income.find({ budget_id: budget._id }).sort({
      createdAt: -1,
      _id: -1,
    });
    return incomes;
  };

  createIncome = async (
    incomedata: IncomePayload,
    userId: string
  ): Promise<IIncome[] | null | undefined> => {
    try {
      let budget = null;
      if (incomedata.budget_id) {
        budget = await Budget.findOne({
          _id: incomedata.budget_id,
          user_id: userId,
        });
      } else if (incomedata.month) {
        budget = await Budget.findOne({
          user_id: userId,
          name: resolveBudgetName(incomedata.month),
        });
      }

      if (!budget) throw notFound("Budget not found");

      const date = incomedata.date ? new Date(incomedata.date) : new Date();
      const month = incomedata.month ?? monthFromDate(date);
      const source = incomedata.source?.trim();
      const note = incomedata.note?.trim();

      const newincome = new Income({
        title: normalizeTitle({ ...incomedata, source, note }),
        price: normalizeAmount(incomedata),
        budget_id: budget._id,
        user_id: userId,
        source,
        note,
        month,
        date,
      });
      await newincome.save();
      const incomes = await this.getIncomes(String(budget._id), userId);
      return incomes;
    } catch (error: unknown) {
      throw error;
    }
  };

  updateIncome = async (
    incomeId: string,
    incomedata: IncomePayload,
    userId: string
  ): Promise<IIncome[] | null | undefined> => {
    try {
      const income = await Income.findById(incomeId);
      if (!income) throw notFound("Income not found");
      const budget = await Budget.findOne({
        _id: income.budget_id,
        user_id: userId,
      });
      if (!budget) throw notFound("Income not found");

      const source = incomedata.source?.trim() ?? income.source;
      const note = incomedata.note?.trim() ?? income.note;
      income.title = normalizeTitle({ ...incomedata, source, note });
      income.price = normalizeAmount({
        amount: incomedata.amount,
        price: incomedata.price ?? income.price,
      });
      income.source = source;
      income.note = note;
      if (incomedata.date) income.date = new Date(incomedata.date);
      if (incomedata.month) income.month = incomedata.month;
      await income.save();
      const incomes = await this.getIncomes(String(budget._id), userId);
      return incomes;
    } catch (error: unknown) {
      throw error;
    }
  };

  deleteIncome = async (
    incomeId: string,
    userId: string
  ): Promise<{ id: string; budgetId: string }> => {
    const income = await Income.findById(incomeId);
    if (!income) throw notFound("Income not found");
    const budget = await Budget.findOne({
      _id: income.budget_id,
      user_id: userId,
    });
    if (!budget) throw notFound("Income not found");

    await Income.deleteOne({ _id: income._id });
    return { id: String(income._id), budgetId: String(budget._id) };
  };
}

export default new IncomeService();
