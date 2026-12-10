import { NextFunction, Request, Response } from "express";
import budgetService from "../services/budget-service";
import { IDate } from "../models/Budget";

class BudgetController {
  addBudget = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetdata } = req.body;
      const budgets = await budgetService.addBudget(
        budgetdata,
        res.locals.userId
      );
      return res.status(201).json(budgets);
    } catch (error) {
      next(error);
    }
  };

  getAllBudgets = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const budgets = await budgetService.getAllBudgets(res.locals.userId);
      return res.status(200).json(budgets);
    } catch (error) {
      next(error);
    }
  };

  getBudget = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { mounth, year } = req.query;

      if (mounth && year) {
        const budget = await budgetService.getBudget(res.locals.userId, {
          mounth: mounth,
          year: year,
        } as IDate);
        return res.status(200).json(budget ?? []);
      }
      return res.status(400).json({ message: "Month and year are required" });
    } catch (error) {
      next(error);
    }
  };

  getDashboard = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { mounth, year } = req.query;
      if (typeof mounth !== "string" || typeof year !== "string") {
        return res.status(400).json({ message: "Month and year are required" });
      }

      const summary = await budgetService.getMonthlyDashboardSummary(
        res.locals.userId,
        { mounth, year }
      );
      return res.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  };

  getBudgetById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const budget = await budgetService.getBudgetById(
        budgetId,
        res.locals.userId
      );
      return res.status(200).json(budget);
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
      const budget = await budgetService.getMinMaxAvarageBudget(
        res.locals.userId,
        from,
        till
      );
      return res.status(200).json(budget);
    } catch (error) {
      next(error);
    }
  };
  updateBudget = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const { income } = req.body;
      const updatedbudget = await budgetService.updateBudget(
        budgetId,
        res.locals.userId,
        income
      );
      return res.status(200).json(updatedbudget);
    } catch (error) {
      next(error);
    }
  };

  updateBudgetDetails = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const updated = await budgetService.updateBudgetDetails(
        budgetId,
        res.locals.userId,
        req.body
      );
      return res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  };

  deleteBudget = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const deleted = await budgetService.deleteBudget(
        budgetId,
        res.locals.userId
      );
      return res.status(204).json(deleted);
    } catch (error) {
      next(error);
    }
  };

  duplicateBudget = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const { targetMonth, targetYear } = (req.body ?? {}) as {
        targetMonth?: number | string;
        targetYear?: number | string;
      };
      const copy = await budgetService.duplicateBudget(
        budgetId,
        res.locals.userId,
        { targetMonth, targetYear }
      );
      if (!copy) return res.status(404).json({ message: "Budget not found" });
      return res.status(201).json(copy);
    } catch (error: unknown) {
      const status = (error as { status?: number })?.status;
      if (status === 409) {
        return res.status(409).json({ message: "Budget for this month already exists" });
      }
      next(error);
    }
  };
}

export default new BudgetController();
