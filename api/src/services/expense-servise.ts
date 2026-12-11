import Budget from "../models/Budget";
import Expense, { IExpense } from "../models/Expenses";
import TravelCost from "../models/TravelCost";
import { ExpenseStats, minMaxAvarage } from "../utils/minMaxAvarage";

const notFound = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 404 });

class ExpenseService {
  getExpenses = async (
    budgetId: string,
    userId: string,
    page: number,
    limit: number,
    from: string,
    till: string
  ): Promise<{ items: IExpense[]; hasMore: boolean }> => {
    try {
      const budget = await Budget.findOne({ _id: budgetId, user_id: userId });
      if (!budget) throw notFound("Budget not found");

      const expenses = await Expense.find({
        budget_id: budget._id,
        createdAt: {
          $gte: new Date(from),
          $lt: new Date(till),
        },
      })
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit + 1)
        .exec();

      return {
        items: expenses.slice(0, limit),
        hasMore: expenses.length > limit,
      };
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw new Error(`Error getting expenses: ${error.message}`);
    }
  };

  getMinMaxAvarageExpenseForDay = async (
    userId: string,
    day: string
  ): Promise<ExpenseStats | null | undefined> => {
    try {
      const start = new Date(day || new Date().toISOString());
      if (Number.isNaN(start.getTime())) {
        throw new Error("Invalid day");
      }
      start.setUTCHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 1);
      const budgets = await Budget.find({ user_id: userId }).select("_id");

      const expensesForDay = await Expense.find({
        budget_id: { $in: budgets.map(({ _id }) => _id) },
        createdAt: { $gte: start, $lt: end },
      });

      return minMaxAvarage(expensesForDay);
    } catch (error: any) {
      throw new Error(`Error getting expense stats for day: ${error.message}`);
    }
  };

  getMinMaxAvarageExpenseForPeriod = async (
    userId: string,
    from: string,
    till: string
  ): Promise<ExpenseStats | null | undefined> => {
    try {
      const budgets = await Budget.find({ user_id: userId }).select("_id");
      const expensesFromPeriod = await Expense.find({
        budget_id: { $in: budgets.map(({ _id }) => _id) },
        createdAt: {
          $gte: new Date(from),
          $lt: new Date(till),
        },
      });

      return minMaxAvarage(expensesFromPeriod);
    } catch (error: any) {
      throw new Error(
        `Error getting expense stats for period : ${error.message}`
      );
    }
  };

  createExpense = async (data: IExpense, userId: string): Promise<IExpense> => {
    try {
      const budget = await Budget.findOne({
        _id: data.budget_id,
        user_id: userId,
      });
      if (!budget) throw notFound("Budget not found");

      const expense = new Expense({
        title: data.title,
        price: data.price,
        budget_id: budget._id,
        travel_id: data.travel_id,
      });
      await expense.save();
      await Budget.updateOne(
        { _id: budget._id, user_id: userId },
        {
          $inc: { budget: -data.price },
        }
      );
      return expense;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw new Error(`Error creating expense: ${error.message}`);
    }
  };

  updateExpense = async (
    id: string,
    budgetId: string,
    userId: string,
    data: IExpense
  ): Promise<IExpense | null | undefined> => {
    try {
      const budget = await Budget.findOne({ _id: budgetId, user_id: userId });
      if (!budget) throw notFound("Budget not found");
      const prevExpense = await Expense.findOne({
        _id: id,
        budget_id: budget._id,
      });
      if (!prevExpense) throw notFound("Expense not found");

      await Budget.updateOne(
        { _id: budget._id, user_id: userId },
        { $inc: { budget: prevExpense.price - data.price } }
      );
      prevExpense.title = data.title;
      prevExpense.price = data.price;
      if (data.travel_id !== undefined) {
        prevExpense.travel_id = data.travel_id;
      }
      const updatedExpense = await prevExpense.save();
      return updatedExpense;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw new Error(`Error updating expense: ${error.message}`);
    }
  };

  updateExpenseTravel = async (
    id: string,
    userId: string,
    travelId: string | null
  ): Promise<IExpense | null | undefined> => {
    try {
      const expense = await Expense.findById(id);
      if (!expense) throw notFound("Expense not found");
      const budget = await Budget.findOne({
        _id: expense.budget_id,
        user_id: userId,
      });
      if (!budget) throw notFound("Expense not found");

      if (travelId) {
        const trip = await TravelCost.findOne({
          _id: travelId,
          user_id: userId,
        });
        if (!trip) throw notFound("Trip not found");
      }

      expense.travel_id = travelId ?? undefined;
      const updatedExpense = await expense.save();
      return updatedExpense;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw new Error(`Error updating expense travel: ${error.message}`);
    }
  };

  getExpensesByTravel = async (
    travelId: string,
    userId: string
  ): Promise<IExpense[]> => {
    try {
      const trip = await TravelCost.findOne({
        _id: travelId,
        user_id: userId,
      });
      if (!trip) throw notFound("Trip not found");

      return Expense.find({ travel_id: travelId }).sort({
        createdAt: -1,
        _id: -1,
      });
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw new Error(`Error getting trip expenses: ${error.message}`);
    }
  };

  deleteExpense = async (
    id: string,
    userId: string
  ): Promise<IExpense | null | undefined> => {
    try {
      const expense = await Expense.findById(id);
      if (!expense) throw notFound("Expense not found");
      const budget = await Budget.findOne({
        _id: expense.budget_id,
        user_id: userId,
      });
      if (!budget) throw notFound("Expense not found");

      const deletedExpense = await Expense.findOneAndDelete({
        _id: expense._id,
        budget_id: budget._id,
      });
      if (!deletedExpense) throw notFound("Expense not found");
      await Budget.updateOne(
        { _id: budget._id, user_id: userId },
        { $inc: { budget: deletedExpense.price } }
      );
      return deletedExpense;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw new Error(`Error updating expense: ${error.message}`);
    }
  };
}

export default new ExpenseService();
