import mongoose from "mongoose";
import TravelCost, { ITravelCosts } from "../models/TravelCost";

const notFound = (message: string): Error & { status: number } =>
  Object.assign(new Error(message), { status: 404 });

export interface CalculationInfo {
  _id: string;
  title: string;
  total: number;
  travelers?: number;
  days?: number;
  currency?: string;
  total_amount?: number;
  whole_total?: number;
  personal_total?: number;
  status?: "dream" | "planned" | "completed";
  planned_month?: string;
  pending_amount?: number;
  linked_budget_id?: string;
  expenses?: unknown[];
  created_at?: string;
}

class TravelCostServise {
  getCalculationById = async (
    id: string,
    userId: string
  ): Promise<ITravelCosts | null | undefined> => {
    try {
      const calculation = await TravelCost.findOne({
        _id: id,
        user_id: userId,
      });
      return calculation;
    } catch (error: unknown) {
      throw error;
    }
  };

  getListCalculation = async (userId: string): Promise<
    CalculationInfo[] | null | undefined
  > => {
    try {
      const calculations = await TravelCost.find({ user_id: userId })
        .select(
          "title total personal_total travelers days currency total_amount status planned_month pending_amount linked_budget_id expenses"
        )
        .sort({ _id: -1 });

      return calculations
        .map((item: ITravelCosts) => {
          const personalTotal =
            item.personal_total ??
            (item.travelers && item.travelers > 0
              ? item.total / item.travelers
              : item.total);

          return {
            _id: String(item._id),
            title: item.title,
            total: Math.round(personalTotal),
            travelers: item.travelers,
            days: item.days,
            currency: item.currency,
            total_amount: item.total_amount,
            whole_total: Number.isFinite(item.total)
              ? Math.round(item.total)
              : undefined,
            personal_total: Math.round(personalTotal),
            status: item.status ?? "dream",
            planned_month: item.planned_month,
            pending_amount: item.pending_amount,
            linked_budget_id: item.linked_budget_id,
            expenses: item.expenses ?? [],
            created_at: item._id
              ? new mongoose.Types.ObjectId(String(item._id)).getTimestamp().toISOString()
              : undefined,
          };
        })
        .filter((item) => !!item.title && !!item.total);
    } catch (error: unknown) {
      throw error;
    }
  };

  createTravelCost = async (
    data: ITravelCosts,
    userId: string
  ): Promise<CalculationInfo[] | null | undefined> => {
    try {
      const travelcost = new TravelCost({ ...data, user_id: userId });
      await travelcost.save();
      const allcalculations = await this.getListCalculation(userId);
      return allcalculations;
    } catch (error: unknown) {
      throw error;
    }
  };

  updateCalculationById = async (
    id: string,
    data: ITravelCosts,
    userId: string
  ): Promise<ITravelCosts | null | undefined> => {
    try {
      const payload = { ...data } as Record<string, unknown>;
      delete payload._id;
      delete payload.__v;
      delete payload.user_id;

      const updated = await TravelCost.findOneAndUpdate(
        { _id: id, user_id: userId },
        { $set: { ...payload, user_id: userId } },
        { new: true, runValidators: true }
      );
      return updated;
    } catch (error: unknown) {
      throw error;
    }
  };

  deleteCalculationById = async (
    id: string,
    userId: string
  ): Promise<CalculationInfo[] | null | undefined> => {
    try {
      const deleted = await TravelCost.findOneAndDelete({
        _id: id,
        user_id: userId,
      });
      if (!deleted) throw notFound("Подорож не знайдена");
      const allcalculations = await this.getListCalculation(userId);
      return allcalculations;
    } catch (error: unknown) {
      throw error;
    }
  };
}

export default new TravelCostServise();
