import Budget, { IBudget, IDate } from "../models/Budget";
import { ExpenseStats, minMaxAvarage } from "../utils/minMaxAvarage";

class BudgetService {
  addBudget = async (
    budgetdata: IBudget,
    userId: string
  ): Promise<IBudget[] | null | undefined> => {
    try {
      const newbudget = new Budget({ ...budgetdata, user_id: userId });
      await newbudget.save();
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
