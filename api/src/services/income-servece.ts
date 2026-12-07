import Income, { IIncome } from "../models/Incomes";
import Budget from "../models/Budget";

const notFound = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 404 });

class IncomeService {
  getIncomes = async (
    budgetId: string,
    userId: string
  ): Promise<IIncome[] | null | undefined> => {
    try {
      const budget = await Budget.findOne({ _id: budgetId, user_id: userId });
      if (!budget) throw notFound("Budget not found");
      const incomes = await Income.find({ budget_id: budgetId });
      return incomes;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw error;
    }
  };

  createIncome = async (
    incomedata: IIncome,
    userId: string
  ): Promise<IIncome[] | null | undefined> => {
    try {
      const budget = await Budget.findOne({
        _id: incomedata.budget_id,
        user_id: userId,
      });
      if (!budget) throw notFound("Budget not found");

      const newincome = new Income({
        title: incomedata.title,
        price: incomedata.price,
        budget_id: budget._id,
      });
      await newincome.save();
      const incomes = await this.getIncomes(
        String(budget._id),
        userId
      );
      return incomes;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw error;
    }
  };

  updateIncome = async (
    incomeId: string,
    incomedata: IIncome,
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

      income.title = incomedata.title;
      income.price = incomedata.price;
      await income.save();
      const incomes = await this.getIncomes(String(budget._id), userId);
      return incomes;
    } catch (error: any) {
      if (error.status === 404) throw error;
      throw error;
    }
  };
}

export default new IncomeService()
