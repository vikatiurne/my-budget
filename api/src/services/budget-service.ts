import mongoose from "mongoose";
import Budget, { IBudget, IDate } from "../models/Budget";
import Expense from "../models/Expenses";
import Income from "../models/Incomes";
import SavingsWallet from "../models/SavingsWallet";
import { ExpenseStats, minMaxAvarage } from "../utils/minMaxAvarage";

export interface DashboardTransaction {
  id: string;
  type: "expense" | "income";
  title: string;
  amount: number;
  createdAt: Date;
}

export interface MonthlyDashboardSummary {
  hasBudget: boolean;
  currentBalance: number | null;
  incomeTotal: number;
  incomeRecordsTotal: number;
  totalIncome: number;
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  expenseTotal: number;
  freePool: number;
  savingsWithdrawnTotal: number;
  recentTransactions: DashboardTransaction[];
}

class BudgetService {
  addBudget = async (
    budgetdata: IBudget,
    userId: string
  ): Promise<IBudget[] | null | undefined> => {
    try {
      const newbudget = new Budget({ ...budgetdata, user_id: userId });
      await newbudget.save();

      const savingsGoal = budgetdata.savings_goal ?? 0;
      if (savingsGoal > 0) {
        await SavingsWallet.findOneAndUpdate(
          { user_id: userId },
          { $inc: { balance: savingsGoal } },
          { new: true, upsert: true, setDefaultsOnInsert: true }
        );
      }

      const allbudgets = this.getAllBudgets(userId);
      return allbudgets;
    } catch (error: any) {
      throw error;
    }
  };

  getBudget = async (
    userId: string,
    date: IDate
  ): Promise<IBudget[] | null | undefined> => {
    try {
      const budget = await Budget.find({
        user_id: userId,
        name: `monthly budget:${date.mounth}_${date.year}`
      });
      return budget;
    } catch (error: any) {
      throw error;
    }
  };

  getAllBudgets = async (
    userId: string
  ): Promise<IBudget[] | null | undefined> => {
    try {
      const budgets = await Budget.find({ user_id: userId });
      return budgets;
    } catch (error: any) {
      throw error;
    }
  };

  getMinMaxAvarageBudget = async (
    userId: string,
    from: string,
    till: string
  ): Promise<ExpenseStats | null | undefined> => {
    try {
      const budgetForPeriod = await Budget.find({
        user_id: userId,
        createdAt: {
          $gte: new Date(from),
          $lt: new Date(till),
        },
      });

      return minMaxAvarage(budgetForPeriod);
    } catch (error: any) {
      throw error;
    }
  };

  getMonthlyDashboardSummary = async (
    userId: string,
    date: IDate
  ): Promise<MonthlyDashboardSummary> => {
    const budget = await Budget.findOne({
      user_id: userId,
      name: `monthly budget:${date.mounth}_${date.year}`,
    });

    if (!budget) {
      return {
        hasBudget: false,
        currentBalance: null,
        incomeTotal: 0,
        incomeRecordsTotal: 0,
        totalIncome: 0,
        monthlyIncome: 0,
        fixedExpenses: 0,
        savingsGoal: 0,
        travelGoal: 0,
        expenseTotal: 0,
        freePool: 0,
        savingsWithdrawnTotal: 0,
        recentTransactions: [],
      };
    }

    const budgetId = new mongoose.Types.ObjectId(String(budget._id));
    const budgetFilter = { budget_id: budgetId };
    const [
      incomeTotals,
      expenseTotals,
      savingsWithdrawalTotals,
      recentIncomes,
      recentExpenses,
    ] = await Promise.all([
        Income.aggregate<{ total: number }>([
          {
            $match: {
              ...budgetFilter,
              savings_flow: { $ne: "deposit" },
            },
          },
          { $group: { _id: null, total: { $sum: "$price" } } },
        ]),
        Expense.aggregate<{ total: number }>([
          { $match: budgetFilter },
          { $group: { _id: null, total: { $sum: "$price" } } },
        ]),
        Income.aggregate<{ total: number }>([
          {
            $match: {
              ...budgetFilter,
              savings_flow: "withdrawal",
            },
          },
          { $group: { _id: null, total: { $sum: "$price" } } },
        ]),
        Income.find(budgetFilter)
          .sort({ createdAt: -1, _id: -1 })
          .limit(5)
          .select("title price createdAt"),
        Expense.find(budgetFilter)
          .sort({ createdAt: -1, _id: -1 })
          .limit(5)
          .select("title price createdAt"),
      ]);

    const recentTransactions: DashboardTransaction[] = [
      ...recentIncomes.map((item) => ({
        id: String(item._id),
        type: "income" as const,
        title: item.title,
        amount: item.price,
        createdAt: item.createdAt,
      })),
      ...recentExpenses.map((item) => ({
        id: String(item._id),
        type: "expense" as const,
        title: item.title,
        amount: item.price,
        createdAt: item.createdAt,
      })),
    ]
      .sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime())
      .slice(0, 5);

    const incomeRecordsTotal = incomeTotals[0]?.total ?? 0;
    const plannedIncome =
      budget.income && budget.income > 0
        ? budget.income
        : budget.monthly_income && budget.monthly_income > 0
          ? budget.monthly_income
          : 0;
    const totalIncome = plannedIncome + incomeRecordsTotal;
    const monthlyIncome = totalIncome > 0 ? totalIncome : incomeRecordsTotal;
    const obligatoryTotal = (budget.obligatory_expenses ?? []).reduce(
      (sum, item) => sum + item.amount,
      0
    );
    const fixedExpenses =
      obligatoryTotal > 0 ? obligatoryTotal : budget.fixed_expenses ?? 0;
    const savingsGoal = budget.savings_goal ?? 0;
    const travelGoal = budget.travel_goal ?? 0;
    const expenseTotal = expenseTotals[0]?.total ?? 0;
    const savingsWithdrawnTotal = savingsWithdrawalTotals[0]?.total ?? 0;
    const freePool = Math.max(
      0,
      totalIncome - fixedExpenses - savingsGoal - travelGoal - expenseTotal
    );

    return {
      hasBudget: true,
      currentBalance: budget.budget,
      incomeTotal: incomeRecordsTotal,
      incomeRecordsTotal,
      totalIncome,
      monthlyIncome,
      fixedExpenses,
      savingsGoal,
      travelGoal,
      expenseTotal,
      freePool,
      savingsWithdrawnTotal,
      recentTransactions,
    };
  };

  getBudgetById = async (
    budgetId: string,
    userId: string
  ): Promise<IBudget | null | undefined> => {
    try {
      const budget = await Budget.findOne({ _id: budgetId, user_id: userId });
      return budget;
    } catch (error: any) {
      throw error;
    }
  };

  updateBudget = async (
    budgetId: string,
    userId: string,
    income: number
  ): Promise<IBudget | null | undefined> => {
    try {
      const updatedBudget = await Budget.findOneAndUpdate(
        { _id: budgetId, user_id: userId },
        { $inc: { budget: income } },
        { new: true }
      );
      return updatedBudget;
    } catch (error: any) {
      throw error;
    }
  };

  deleteBudget = async (
    budgetId: string,
    userId: string
  ): Promise<IBudget | null | undefined> => {
    try {
      const deleted = await Budget.findOneAndDelete({
        _id: budgetId,
        user_id: userId,
      });
      return deleted;
    } catch (error: any) {
      throw error;
    }
  };
}

export default new BudgetService();
