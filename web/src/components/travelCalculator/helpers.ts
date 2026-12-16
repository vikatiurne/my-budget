import {
  CATEGORIES,
  CATEGORY_MAP,
  type CategoryDef,
  type CategoryKey,
} from "./categories";
import { convert, type Currency, type Rates } from "./currency";
import type { Expense } from "./types";

export const EMPTY_CATEGORY_TOTALS = CATEGORIES.reduce(
  (acc, category) => {
    acc[category.key] = 0;
    return acc;
  },
  {} as Record<CategoryKey, number>
);

export interface ExpenseGroup {
  category: CategoryDef;
  expenses: Expense[];
  total: number;
}

export function groupExpensesByCategory(
  expenses: Expense[],
  days: number,
  displayCurrency: Currency,
  rates: Rates
): ExpenseGroup[] {
  const grouped = new Map<CategoryKey, ExpenseGroup>();

  for (const expense of expenses) {
    const convertedTotal = convert(
      getExpenseTotal(expense, days),
      expense.currency,
      displayCurrency,
      rates
    );
    const group = grouped.get(expense.category);

    if (group) {
      group.expenses.push(expense);
      group.total += convertedTotal;
    } else {
      grouped.set(expense.category, {
        category: CATEGORY_MAP[expense.category],
        expenses: [expense],
        total: convertedTotal,
      });
    }
  }

  return [...grouped.values()].sort((a, b) => b.total - a.total);
}

export function getEffectiveDaysCount(
  isDaily: boolean,
  daysCount: number,
  tripDays: number
) {
  const maxDays = Math.max(1, tripDays);
  if (isDaily) return maxDays;
  const rawDays =
    Number.isFinite(daysCount) && daysCount > 0 ? Math.round(daysCount) : 1;
  return Math.min(rawDays, maxDays);
}

export function getExpenseDaysCount(
  expense: Pick<Expense, "isDaily" | "daysCount">,
  tripDays: number
) {
  return getEffectiveDaysCount(
    expense.isDaily,
    expense.daysCount,
    tripDays
  );
}

export function getExpenseTotal(
  expense: Pick<Expense, "amount" | "quantity" | "isDaily" | "daysCount">,
  tripDays: number
) {
  const quantity =
    Number.isFinite(expense.quantity) && expense.quantity > 0
      ? Math.round(expense.quantity)
      : 1;
  const dayMultiplier = getExpenseDaysCount(expense, tripDays);
  return Number((expense.amount * quantity * dayMultiplier).toFixed(2));
}

export function createId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
