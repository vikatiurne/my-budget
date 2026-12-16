import { Flower2, Leaf, Plane, Snowflake, Sun } from "lucide-react";
import { getMonthName } from "@/utils/date";
import {
  CATEGORY_MAP,
  type CategoryKey,
} from "@/components/travelCalculator/categories";
import {
  CURRENCY_SYMBOLS,
  type Currency,
} from "@/components/travelCalculator/currency";
import type { ICalculationInfo, TravelStatus } from "@/types/types";

export type StatusFilter = "all" | TravelStatus;
export type SortOption = "dateDesc" | "dateAsc" | "amountDesc" | "amountAsc";

export interface SeasonMeta {
  icon: typeof Snowflake;
  accent: string;
  key: "winter" | "spring" | "summer" | "autumn";
}

export interface CategoryShare {
  key: CategoryKey;
  value: number;
  share: number;
}

export function getSeason(monthIndex: number): SeasonMeta {
  if (Number.isNaN(monthIndex)) {
    return { icon: Plane, accent: "#1F4D3F", key: "autumn" };
  }
  if (monthIndex === 11 || monthIndex <= 1) {
    return { icon: Snowflake, accent: "#3b82f6", key: "winter" };
  }
  if (monthIndex <= 4) {
    return { icon: Flower2, accent: "#14b8a6", key: "spring" };
  }
  if (monthIndex <= 7) {
    return { icon: Sun, accent: "#d97a4a", key: "summer" };
  }
  return { icon: Leaf, accent: "#a855f7", key: "autumn" };
}

export function tripMonthIndex(trip: ICalculationInfo): number {
  if (trip.planned_month) {
    const [, month] = trip.planned_month.split("-");
    const parsed = Number(month);
    if (Number.isFinite(parsed)) return parsed - 1;
  }
  if (trip.created_at) {
    const date = new Date(trip.created_at);
    if (!Number.isNaN(date.getTime())) return date.getMonth();
  }
  return Number.NaN;
}

export function tripCurrency(trip: ICalculationInfo): Currency {
  return trip.currency && trip.currency in CURRENCY_SYMBOLS
    ? (trip.currency as Currency)
    : "UAH";
}

export function wholeTotal(trip: ICalculationInfo): number {
  if (
    typeof trip.total_amount === "number" &&
    Number.isFinite(trip.total_amount)
  ) {
    return Math.round(trip.total_amount);
  }
  const travelers = Math.max(1, trip.travelers ?? 1);
  const whole =
    typeof trip.whole_total === "number" && Number.isFinite(trip.whole_total)
      ? trip.whole_total
      : (trip.personal_total ?? trip.total) * travelers;
  return Math.round(whole);
}

export function perPersonTotal(trip: ICalculationInfo): number {
  if (
    typeof trip.total_amount === "number" &&
    Number.isFinite(trip.total_amount) &&
    typeof trip.whole_total === "number" &&
    Number.isFinite(trip.whole_total) &&
    trip.whole_total > 0 &&
    typeof trip.personal_total === "number"
  ) {
    return Math.round(
      trip.personal_total * (trip.total_amount / trip.whole_total)
    );
  }
  return Math.round(trip.personal_total ?? trip.total);
}

export function perDayTotal(trip: ICalculationInfo): number {
  const days = Math.max(1, trip.days ?? 1);
  return Math.round(wholeTotal(trip) / days);
}

function tripTimestamp(trip: ICalculationInfo): number {
  if (trip.planned_month) {
    const [year, month] = trip.planned_month.split("-");
    const parsedYear = Number(year);
    const parsedMonth = Number(month);
    if (Number.isFinite(parsedYear) && Number.isFinite(parsedMonth)) {
      return new Date(parsedYear, parsedMonth - 1, 1).getTime();
    }
  }
  if (trip.created_at) {
    const timestamp = new Date(trip.created_at).getTime();
    if (!Number.isNaN(timestamp)) return timestamp;
  }
  return 0;
}

function tripAmount(trip: ICalculationInfo): number {
  const travelers = Math.max(1, trip.travelers ?? 1);
  return (
    trip.whole_total ??
    (trip.personal_total ?? trip.total) * travelers
  );
}

export function sortTrips(
  trips: ICalculationInfo[],
  sort: SortOption
): ICalculationInfo[] {
  return [...trips].sort((left, right) => {
    if (sort === "amountDesc") return tripAmount(right) - tripAmount(left);
    if (sort === "amountAsc") return tripAmount(left) - tripAmount(right);
    const leftDate = tripTimestamp(left);
    const rightDate = tripTimestamp(right);
    return sort === "dateDesc"
      ? rightDate - leftDate
      : leftDate - rightDate;
  });
}

export function categoryShares(trip: ICalculationInfo): CategoryShare[] {
  const totals = new Map<CategoryKey, number>();
  const tripDays = Math.max(1, trip.days ?? 1);
  for (const expense of trip.expenses ?? []) {
    const quantity =
      typeof expense.quantity === "number" && expense.quantity > 0
        ? Math.round(expense.quantity)
        : 1;
    const daysCount =
      typeof expense.days_count === "number" && expense.days_count > 0
        ? Math.min(Math.round(expense.days_count), tripDays)
        : 1;
    const dayMultiplier = expense.is_daily ? tripDays : daysCount;
    const value = (expense.amount ?? 0) * quantity * dayMultiplier;
    const key = (
      expense.category in CATEGORY_MAP ? expense.category : "other"
    ) as CategoryKey;
    totals.set(key, (totals.get(key) ?? 0) + value);
  }
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
  return [...totals.entries()]
    .map(([key, value]) => ({
      key,
      value,
      share: total > 0 ? value / total : 0,
    }))
    .sort((left, right) => right.value - left.value);
}

export function topCategories(
  trip: ICalculationInfo,
  limit = 3
): CategoryShare[] {
  return categoryShares(trip).slice(0, limit);
}

export function formatTripDate(
  trip: ICalculationInfo,
  locale: string,
  nominative: boolean
): string {
  if (trip.planned_month) {
    const [year, month] = trip.planned_month.split("-");
    const monthIndex = Number(month) - 1;
    if (Number.isFinite(monthIndex)) {
      return `${getMonthName(monthIndex, locale, nominative ? "nominative" : "genitive")} ${year}`;
    }
  }
  if (trip.created_at) {
    const date = new Date(trip.created_at);
    if (!Number.isNaN(date.getTime())) {
      return date.toLocaleDateString(locale === "uk" ? "uk-UA" : "en-US", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  }
  return "";
}
