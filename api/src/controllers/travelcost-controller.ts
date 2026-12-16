import { NextFunction, Request, Response } from "express";
import { notifyGuests } from "../events/travel-events";
import travelcostServise from "../services/travelcost-servise";

const notifyTravelUpdated = (travelId: string): void => {
  notifyGuests(travelId, "travel_updated", {
    travelId,
    timestamp: new Date().toISOString(),
  });
};

const notifyExpensesChanged = (travelId: string): void => {
  notifyGuests(travelId, "expenses_changed", {
    travelId,
    timestamp: new Date().toISOString(),
  });
};

class TravelCostController {
  getCalculationById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      const calculatoin = await travelcostServise.getCalculationById(
        id,
        res.locals.userId
      );
      if (!calculatoin) {
        res.status(404).json({ message: "Подорож не знайдена" });
        return;
      }
      res.status(200).json(calculatoin);
    } catch (error) {
      next(error);
    }
  };

  getListCalculation = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const list = await travelcostServise.getListCalculation(
        res.locals.userId
      );
      res.status(200).json(list);
    } catch (error) {
      next(error);
    }
  };

  createTravelCost = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { data } = req.body;
      const list = await travelcostServise.createTravelCost(
        data,
        res.locals.userId
      );
      res.status(201).json(list);
    } catch (error) {
      next(error);
    }
  };

  updateCalculationById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      const { data } = req.body;
      const calculation = await travelcostServise.updateCalculationById(
        id,
        data,
        res.locals.userId
      );
      if (!calculation) {
        res.status(404).json({ message: "Подорож не знайдена" });
        return;
      }
      notifyTravelUpdated(String(calculation._id));
      res.status(200).json(calculation);
    } catch (error) {
      next(error);
    }
  };

  addExpense = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      const payload = req.body?.data ?? req.body;
      const calculation = await travelcostServise.addExpense(
        id,
        res.locals.userId,
        payload
      );
      notifyExpensesChanged(String(calculation._id));
      res.status(201).json(calculation);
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
      const { id, expenseId } = req.params;
      const payload = req.body?.data ?? req.body;
      const calculation = await travelcostServise.updateExpense(
        id,
        res.locals.userId,
        expenseId,
        payload
      );
      notifyExpensesChanged(String(calculation._id));
      res.status(200).json(calculation);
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
      const { id, expenseId } = req.params;
      const calculation = await travelcostServise.deleteExpense(
        id,
        res.locals.userId,
        expenseId
      );
      notifyExpensesChanged(String(calculation._id));
      res.status(200).json(calculation);
    } catch (error) {
      next(error);
    }
  };

  deleteCalculationById = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { id } = req.params;
      const list = await travelcostServise.deleteCalculationById(
        id,
        res.locals.userId
      );
      notifyGuests(id, "share_revoked", {
        travelId: id,
        reason: "deleted",
        timestamp: new Date().toISOString(),
      });
      res.status(200).json(list);
    } catch (error) {
      next(error);
    }
  };
}

export default new TravelCostController();
