import { CATEGORY_MAP, type CategoryKey } from "./categories";
import type { Currency } from "./currency";
import type { Expense } from "./types";

export const CALCULATOR_STORAGE_KEY = "my-budget:travel-calculator";

export interface CalculatorSnapshot {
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

export function normalizeStoredExpenses(value: unknown): Expense[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isStoredExpense).map((expense) => ({
    ...expense,
    splitType: expense.splitType === "individual" ? "individual" : "shared",
  }));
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
