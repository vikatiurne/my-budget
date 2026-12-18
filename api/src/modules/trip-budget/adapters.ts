import type {
  Balance,
  Expense,
  Participant,
  SplitMode,
  TripInput,
} from "./types";
import { buildEqualShares } from "./lib/calc";

export interface AppTravelExpense {
  id?: string;
  title: string;
  category?: string;
  amount: number;
  quantity?: number;
  is_daily?: boolean;
  days_count?: number;
  currency?: string;
  split_type?: string;
  splitMode?: SplitMode;
  shares?: { participantId: string; amount: number }[];
  amountBase?: number;
  paidBy?: string;
  created_by?: string;
  guest_id?: string;
  guest_name?: string;
  is_published?: boolean;
  is_deleted?: boolean;
  delete_published?: boolean;
  created_at?: Date;
}

export interface AppTravelCost {
  title: string;
  user_id: string;
  currency?: string;
  travelers?: number;
  days?: number;
  status?: string;
  total?: number;
  total_amount?: number;
  personal_total?: number;
  participants?: { id: string; name: string }[];
  expenses?: AppTravelExpense[];
}

export function travelExpenseToInternal(
  e: AppTravelExpense,
  participants: Participant[],
  baseCurrency: string,
  rates: Record<string, number>
): Expense {
  const shares =
    e.shares?.map((s) => ({ participantId: s.participantId, amount: s.amount ?? 0 })) ??
    (() => {
      if (e.splitMode === "individual") {
        return participants.map((p) => ({
          participantId: p.id,
          amount: p.id === (e.paidBy ?? "") ? e.amountBase ?? 0 : 0,
        }));
      }
      return buildEqualShares(participants, e.amountBase ?? 0);
    })();

  return {
    id: e.id ?? "",
    title: e.title,
    amount: e.amount,
    currency: e.currency ?? baseCurrency,
    paidBy: e.paidBy ?? "",
    splitMode: (e.splitMode ?? "equal") as SplitMode,
    shares,
    amountBase: e.amountBase ?? 0,
    quantity: e.quantity,
    is_daily: e.is_daily,
    days_count: e.days_count,
    category: e.category,
  };
}

export function internalTripToTravelCost(
  trip: TripInput,
  ownerId: string
): AppTravelCost {
  return {
    title: trip.title,
    user_id: ownerId,
    currency: trip.currency,
    travelers: trip.travelers ?? trip.participants.length,
    status: "dream",
    total: 0,
    total_amount: 0,
    personal_total: 0,
    participants: trip.participants.map((p) => ({ id: p.id, name: p.name })),
    expenses: trip.expenses.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category ?? "other",
      amount: e.amount,
      quantity: e.quantity,
      is_daily: e.is_daily,
      days_count: e.days_count,
      currency: e.currency,
      split_type: e.splitMode,
      splitMode: e.splitMode,
      shares: e.shares,
      amountBase: e.amountBase,
      paidBy: e.paidBy,
      created_by: "owner",
      is_published: true,
      is_deleted: false,
      delete_published: false,
      created_at: new Date(),
    })),
  };
}

export function travelCostToBalancesInput(
  trip: AppTravelCost,
  rates: Record<string, number>,
  baseCurrency: string
): Pick<TripInput, "currency" | "participants" | "expenses"> {
  const participants: Participant[] = (trip.participants ?? []).map((p) => ({
    id: p.id,
    name: p.name,
  }));
  const expenses: Expense[] = (trip.expenses ?? []).map((e) =>
    travelExpenseToInternal(e, participants, baseCurrency, rates)
  );
  return { currency: trip.currency ?? baseCurrency, participants, expenses };
}

export function adaptBalance(b: Balance): Balance {
  return {
    participantId: b.participantId,
    name: b.name,
    paidTotal: Number(b.paidTotal ?? 0),
    totalShare: Number(b.totalShare ?? 0),
    net: Number(b.net ?? 0),
    selfShare: Number(b.selfShare ?? 0),
  };
}
