import { ITravelCosts, ITravelExpense } from "../models/TravelCost";

export const clampExpenseCount = (
  value: unknown,
  fallback: number
): number => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(99, Math.max(1, Math.round(parsed)));
};

export const isOwnerVisibleTravelExpense = (
  expense: ITravelExpense
): boolean => {
  if (expense.created_by !== "guest") return true;
  if (expense.is_published === false) return false;
  if (expense.delete_published === true) return false;
  return true;
};

export const isGuestVisibleTravelExpense = (
  expense: ITravelExpense,
  guestId: string
): boolean => {
  if (expense.created_by !== "guest") return true;

  const isOwn = Boolean(guestId) && expense.guest_id === guestId;
  if (isOwn) return expense.is_deleted !== true;

  return isOwnerVisibleTravelExpense(expense);
};

export const getTravelExpenseTotal = (
  expense: ITravelExpense,
  tripDays: number
): number => {
  const quantity = clampExpenseCount(expense.quantity, 1);
  const days = expense.is_daily
    ? Math.max(1, tripDays)
    : clampExpenseCount(expense.days_count, 1);
  return Number((expense.amount * quantity * days).toFixed(2));
};

const addMoneyDelta = (current: number, delta: number): number =>
  Math.max(0, Number((current + delta).toFixed(2)));

export const adjustTravelTotals = (
  trip: ITravelCosts,
  expense: ITravelExpense,
  direction: 1 | -1
): void => {
  const value = getTravelExpenseTotal(expense, trip.days ?? 1);
  const tripCurrency = trip.currency ?? "UAH";
  const currentTotalAmount = Number(trip.total_amount ?? 0);

  if (expense.currency === tripCurrency) {
    trip.total_amount = addMoneyDelta(
      currentTotalAmount,
      value * direction
    );
  }

  if (expense.currency === "UAH") {
    const currentTotal = Number(trip.total ?? 0);
    trip.total = addMoneyDelta(currentTotal, value * direction);

    const travelers =
      trip.travelers && trip.travelers > 0 ? trip.travelers : 1;
    const personalDelta =
      expense.split_type === "individual" ? value : value / travelers;
    const currentPersonal = Number(trip.personal_total ?? 0);
    trip.personal_total = addMoneyDelta(
      currentPersonal,
      personalDelta * direction
    );
  }
};

const EXPENSE_CATEGORIES = [
  "hotels",
  "transport",
  "insurance",
  "roadTax",
  "landmarks",
  "food",
  "activities",
  "other",
];

const CURRENCIES = ["UAH", "EUR", "USD", "PLN"];

export interface TravelExpenseInput {
  id?: string;
  title?: string;
  category?: string;
  amount?: number;
  quantity?: number;
  is_daily?: boolean;
  days_count?: number;
  currency?: string;
  split_type?: string;
}

export const normalizeTravelExpense = (
  input: TravelExpenseInput,
  fallback?: ITravelExpense
): ITravelExpense => {
  const title = String(input.title ?? fallback?.title ?? "").trim().slice(0, 120);
  const amount = Number(input.amount ?? fallback?.amount ?? 0);
  if (!title || !Number.isFinite(amount) || amount <= 0) {
    throw Object.assign(new Error("Вкажіть назву та суму витрати"), {
      status: 400,
    });
  }

  const rawCategory = String(input.category ?? fallback?.category ?? "other");
  const category = EXPENSE_CATEGORIES.includes(rawCategory)
    ? rawCategory
    : "other";
  const rawCurrency = String(
    input.currency ?? fallback?.currency ?? "UAH"
  ).toUpperCase();
  const currency = CURRENCIES.includes(rawCurrency) ? rawCurrency : "UAH";
  const splitType =
    (input.split_type ?? fallback?.split_type) === "individual"
      ? "individual"
      : "shared";

  return {
    id: fallback?.id ?? (String(input.id ?? "").trim() || undefined),
    title,
    category,
    amount: Number(amount.toFixed(2)),
    quantity: clampExpenseCount(
      input.quantity ?? fallback?.quantity,
      1
    ),
    is_daily:
      input.is_daily === undefined
        ? Boolean(fallback?.is_daily)
        : Boolean(input.is_daily),
    days_count: clampExpenseCount(
      input.days_count ?? fallback?.days_count,
      1
    ),
    currency,
    split_type: splitType,
    created_by: fallback?.created_by ?? "owner",
    guest_id: fallback?.guest_id,
    guest_name: fallback?.guest_name,
    is_published: fallback?.is_published,
    is_deleted: fallback?.is_deleted,
    delete_published: fallback?.delete_published,
    created_at: fallback?.created_at ?? new Date(),
  };
};
