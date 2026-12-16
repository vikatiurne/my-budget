import { NextFunction, Request, Response } from "express";
import savingsService, {
  SavingsDepositType,
} from "../services/savings-service";

class SavingsController {
  getWallet = async (
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const wallet = await savingsService.getWallet(res.locals.userId);
      return res.status(200).json(wallet);
    } catch (error) {
      next(error);
    }
  };

  deposit = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { amount, type } = req.body ?? {};
      const wallet = await savingsService.deposit(
        res.locals.userId,
        amount,
        type as SavingsDepositType
      );
      return res.status(200).json(wallet);
    } catch (error) {
      next(error);
    }
  };

  withdraw = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { amount, month } = req.body ?? {};
      const wallet = await savingsService.withdraw(
        res.locals.userId,
        amount,
        typeof month === "string" ? month : undefined
      );
      return res.status(200).json(wallet);
    } catch (error) {
      next(error);
    }
  };
}

export default new SavingsController();
