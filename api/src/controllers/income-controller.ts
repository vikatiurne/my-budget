import { NextFunction, Request, Response } from "express";
import incomeServece from "../services/income-servece";

class IncomeController {
  getIncomes = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { budgetId } = req.params;
      const { month } = req.query;

      if (typeof month === "string" && month) {
        const incomes = await incomeServece.getIncomesByMonth(
          month,
          res.locals.userId
        );
        return res.status(200).json(incomes);
      }

      if (!budgetId) {
        return res.status(400).json({ message: "budgetId or month is required" });
      }

      const incomes = await incomeServece.getIncomes(
        budgetId,
        res.locals.userId
      );
      return res.status(200).json(incomes);
    } catch (error) {
      next(error);
    }
  };

  createIncome = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const incomedata = req.body?.incomedata ?? req.body;
      const incomes = await incomeServece.createIncome(
        incomedata,
        res.locals.userId
      );
      return res.status(201).json(incomes);
    } catch (error) {
      next(error);
    }
  };

  updateIncomes = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const incomedata = req.body?.incomedata ?? req.body;
      const { incomeId } = req.params;
      const incomes = await incomeServece.updateIncome(
        incomeId,
        incomedata,
        res.locals.userId
      );
      return res.status(200).json(incomes);
    } catch (error) {
      next(error);
    }
  };

  deleteIncome = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { incomeId } = req.params;
      const deleted = await incomeServece.deleteIncome(
        incomeId,
        res.locals.userId
      );
      return res.status(200).json(deleted);
    } catch (error) {
      next(error);
    }
  };
}

export default new IncomeController();
