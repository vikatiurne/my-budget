import type { ITravelExpense } from "@/types/types";
import { CATEGORY_MAP, type CategoryKey } from "./categories";
import { CURRENCY_SYMBOLS, type Currency } from "./currency";
import { createId } from "./helpers";
import type { Expense } from "./types";

export function toCategoryKey(value: string): CategoryKey {
  return value in CATEGORY_MAP ? (value as CategoryKey) : "other";
}

export function toCurrency(value: string | undefined): Currency {
  return value && value in CURRENCY_SYMBOLS ? (value as Currency) : "UAH";
}

export function toExpense(item: ITravelExpense): Expense {
  const quantity =
    typeof item.quantity === "number" && item.quantity > 0
      ? Math.round(item.quantity)
      : 1;
  const daysCount =
    typeof item.days_count === "number" && item.days_count > 0
      ? Math.round(item.days_count)
      : 1;

  return {
    id: item.id ?? createId(),
    title: item.title,
    category: toCategoryKey(item.category),
    amount: item.amount,
    currency: toCurrency(item.currency),
    splitType: item.split_type === "individual" ? "individual" : "shared",
    quantity,
    isDaily: Boolean(item.is_daily),
    daysCount,
    createdBy: item.created_by === "guest" ? "guest" : "owner",
    guestId: item.guest_id,
    guestName: item.guest_name,
    createdAt: item.created_at,
  };
}

export function toTravelExpense(expense: Expense): ITravelExpense {
  return {
    id: expense.id,
    title: expense.title,
    category: expense.category,
    amount: expense.amount,
    quantity: expense.quantity,
    is_daily: expense.isDaily,
    days_count: expense.daysCount,
    currency: expense.currency,
    split_type: expense.splitType,
    created_by: expense.createdBy,
    guest_id: expense.guestId,
    guest_name: expense.guestName,
    created_at: expense.createdAt,
  };
}
