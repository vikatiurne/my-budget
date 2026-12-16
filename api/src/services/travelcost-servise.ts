import { randomUUID } from "crypto";
import mongoose from "mongoose";
import TravelCost, { ITravelCosts, ITravelExpense } from "../models/TravelCost";
import {
  adjustTravelTotals,
  isOwnerVisibleTravelExpense,
  normalizeTravelExpense,
  TravelExpenseInput,
} from "../utils/travel-expense";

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
      if (calculation) {
        calculation.expenses = (calculation.expenses ?? []).filter(
          isOwnerVisibleTravelExpense
        );
      }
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
            expenses: (item.expenses ?? []).filter(
              isOwnerVisibleTravelExpense
            ),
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
      const payload = { ...data } as Record<string, unknown>;
      delete payload.shared_links;
      const travelcost = new TravelCost({ ...payload, user_id: userId });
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
      const existing = await TravelCost.findOne({
        _id: id,
        user_id: userId,
      });
      if (!existing) return null;

      const payload = { ...data } as Record<string, unknown>;
      delete payload._id;
      delete payload.__v;
      delete payload.user_id;
      delete payload.shared_links;

      if (Array.isArray(payload.expenses)) {
        const previousById = new Map(
          (existing.expenses ?? [])
            .filter((expense) => expense.id)
            .map((expense) => [expense.id as string, expense])
        );
        const merged = (payload.expenses as ITravelExpense[]).map(
          (expense) => {
            const previous = expense.id
              ? previousById.get(expense.id)
              : undefined;
            if (!previous) return expense;
            return {
              ...expense,
              created_by: previous.created_by,
              guest_id: previous.guest_id,
              guest_name: previous.guest_name,
              is_published: previous.is_published,
              is_deleted: previous.is_deleted,
              delete_published: previous.delete_published,
              created_at: previous.created_at,
            };
          }
        );
        const hidden = (existing.expenses ?? []).filter(
          (expense) => !isOwnerVisibleTravelExpense(expense)
        );
        payload.expenses = [...merged, ...hidden];
      }

      const updated = await TravelCost.findOneAndUpdate(
        { _id: id, user_id: userId },
        { $set: { ...payload, user_id: userId } },
        { new: true, runValidators: true }
      );
      if (updated) {
        updated.expenses = (updated.expenses ?? []).filter(
          isOwnerVisibleTravelExpense
        );
      }
      return updated;
    } catch (error: unknown) {
      throw error;
    }
  };

  addExpense = async (
    id: string,
    userId: string,
    input: TravelExpenseInput
  ): Promise<ITravelCosts> => {
    const trip = await TravelCost.findOne({ _id: id, user_id: userId });
    if (!trip) throw notFound("Подорож не знайдена");

    const expense: ITravelExpense = normalizeTravelExpense(input);
    expense.id = expense.id || randomUUID();
    expense.created_by = "owner";
    expense.is_published = true;
    expense.is_deleted = false;
    expense.delete_published = false;
    expense.created_at = new Date();
    trip.expenses = [...(trip.expenses ?? []), expense];
    adjustTravelTotals(trip, expense, 1);
    await trip.save();
    return trip;
  };

  updateExpense = async (
    id: string,
    userId: string,
    expenseId: string,
    input: TravelExpenseInput
  ): Promise<ITravelCosts> => {
    const trip = await TravelCost.findOne({ _id: id, user_id: userId });
    if (!trip) throw notFound("Подорож не знайдена");

    const index = (trip.expenses ?? []).findIndex(
      (item) => item.id === expenseId
    );
    if (index < 0) throw notFound("Витрату не знайдено");

    const previous = trip.expenses![index];
    const updated = normalizeTravelExpense(input, previous);
    updated.id = previous.id ?? expenseId;

    adjustTravelTotals(trip, previous, -1);
    trip.expenses![index] = updated;
    adjustTravelTotals(trip, updated, 1);
    await trip.save();
    return trip;
  };

  deleteExpense = async (
    id: string,
    userId: string,
    expenseId: string
  ): Promise<ITravelCosts> => {
    const trip = await TravelCost.findOne({ _id: id, user_id: userId });
    if (!trip) throw notFound("Подорож не знайдена");

    const expense = (trip.expenses ?? []).find(
      (item) => item.id === expenseId
    );
    if (!expense) throw notFound("Витрату не знайдено");

    trip.expenses = (trip.expenses ?? []).filter(
      (item) => item.id !== expenseId
    );
    adjustTravelTotals(trip, expense, -1);
    await trip.save();
    return trip;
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
