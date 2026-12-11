import { NextFunction, Request, Response } from "express";
import expenseServise from "../services/expense-servise";

const parsePositiveInteger = (
  value: unknown,
  fallback: number
): number | undefined => {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) return undefined;

  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : undefined;
};

class ExpenseController {
  getExpenses = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const pageQuery = req.query.page;
      const limitQuery = req.query.limit;
      const from = req.query.from;
      const till = req.query.till;

      const page = parsePositiveInteger(pageQuery, 1);
      const limit = parsePositiveInteger(limitQuery, 200);

      if (typeof from !== "string" || typeof till !== "string")
        return res.status(400).json({ message: "Invalid date parametr" });
      if (page === undefined || limit === undefined || limit > 200)
        return res
          .status(400)
          .json({ message: "Invalid pagination parameters" });

      const expenses = await expenseServise.getExpenses(
        budgetId,
        res.locals.userId,
        page,
        limit,
        from,
        till
      );
      res.setHeader("X-Has-More", String(expenses.hasMore));
      res.status(200).json(expenses.items);
    } catch (error) {
      next(error);
    }
  };

  getStatsForDay = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { day } = req.query;
      if (typeof day !== "string")
        return res.status(400).json({ message: "Invalid day parametr" });
      const stats = await expenseServise.getMinMaxAvarageExpenseForDay(
        res.locals.userId,
        day
      );
      res.status(200).json(stats);
    } catch (error) {
      next(error);
    }
  };
  getStatsForPeriod = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { from, till } = req.query;
      if (typeof from !== "string" || typeof till !== "string")
        return res.status(400).json({ message: "Invalid date parametr" });
      const stats = await expenseServise.getMinMaxAvarageExpenseForPeriod(
        res.locals.userId,
        from,
        till
      );
      res.status(200).json(stats);
    } catch (error) {
      next(error);
    }
  };

  createExpense = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { data } = req.body;
      const expense = await expenseServise.createExpense(
        data,
        res.locals.userId
      );
      res.status(201).json(expense);
    } catch (error) {
      next(error);
    }
  };
  updateExpense = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id, budgetId } = req.params;
      const { data } = req.body;
      const expense = await expenseServise.updateExpense(
        id,
        budgetId,
        res.locals.userId,
        data
      );
      res.status(200).json(expense);
    } catch (error) {
      next(error);
    }
  };
  updateExpenseTravel = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      const rawTravelId = req.body?.travel_id;
      const travelId =
        typeof rawTravelId === "string" && rawTravelId.trim().length > 0
          ? rawTravelId
          : null;
      const expense = await expenseServise.updateExpenseTravel(
        id,
        res.locals.userId,
        travelId
      );
      if (!expense) {
        return res.status(404).json({ message: "Expense not found" });
      }
      res.status(200).json(expense);
    } catch (error) {
      next(error);
    }
  };

  getExpensesByTravel = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { travelId } = req.params;
      const expenses = await expenseServise.getExpensesByTravel(
        travelId,
        res.locals.userId
      );
      res.status(200).json(expenses);
    } catch (error) {
      next(error);
    }
  };

  deleteExpense = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      const expense = await expenseServise.deleteExpense(
        id,
        res.locals.userId
      );
      res.status(200).json(expense);
    } catch (error) {
      next(error);
    }
  };
}

export default new ExpenseController();
