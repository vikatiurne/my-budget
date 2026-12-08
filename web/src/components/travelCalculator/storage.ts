import { CATEGORY_MAP, type CategoryKey } from "./categories";
import type { Currency } from "./currency";
import type { Expense } from "./types";

export const CALCULATOR_STORAGE_KEY = "my-budget:travel-calculator";
export const CALCULATOR_SCHEMA_VERSION = 3;
export const BASE_AMOUNT_SCHEMA_VERSION = 2;

export interface CalculatorSnapshot {
  schemaVersion?: number;
  tripTitle: string;
  days: number;
  travelers: number;
  displayCurrency: Currency;
  selectedCategory: CategoryKey;
  onlySelected: boolean;
  expenses: Expense[];
  fuelDistance: string;
  fuelMileage: string;
  fuelPrice: string;
  fuelRoundTrip: boolean;
  formTitle: string;
  formAmount: string;
}

function isStoredExpense(value: unknown): value is Expense {
  if (!value || typeof value !== "object") return false;
  const expense = value as Record<string, unknown>;
  return (
    typeof expense.id === "string" &&
    typeof expense.title === "string" &&
    typeof expense.category === "string" &&
    expense.category in CATEGORY_MAP &&
    typeof expense.amount === "number" &&
    typeof expense.currency === "string"
  );
}

interface NormalizeStoredExpensesOptions {
  legacyTotals?: boolean;
  legacyDays?: number;
  legacyDaysCount?: boolean;
}

export function normalizeStoredExpenses(
  value: unknown,
  options: NormalizeStoredExpensesOptions = {}
): Expense[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isStoredExpense).map((expense) => {
    const quantity =
      typeof expense.quantity === "number" && expense.quantity > 0
        ? Math.round(expense.quantity)
        : 1;
    const isDaily = Boolean(expense.isDaily);
    const daysCount = options.legacyDaysCount
      ? isDaily
        ? Math.max(1, options.legacyDays ?? 1)
        : 1
      : typeof expense.daysCount === "number" && expense.daysCount > 0
        ? Math.round(expense.daysCount)
        : 1;
    const multiplier = quantity * (isDaily ? daysCount : 1);
    const amount =
      options.legacyTotals && multiplier > 1
        ? Number((expense.amount / multiplier).toFixed(2))
        : expense.amount;
    return {
      ...expense,
      amount,
      splitType:
        expense.splitType === "individual" ? "individual" : "shared",
      quantity,
      isDaily,
      daysCount,
    };
  });
}

export function loadCalculatorSnapshot(): Partial<CalculatorSnapshot> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CALCULATOR_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as Partial<CalculatorSnapshot>;
  } catch {
    return null;
  }
}

export function saveCalculatorSnapshot(snapshot: CalculatorSnapshot) {
  try {
    window.localStorage.setItem(
      CALCULATOR_STORAGE_KEY,
      JSON.stringify(snapshot)
    );
  } catch {
    // ignore storage errors (private mode / quota exceeded)
  }
}
