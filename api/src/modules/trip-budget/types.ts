export type TripStatus = "dream" | "planned" | "completed";
export type SplitMode = "equal" | "custom" | "individual";
export type SettlementStatus = "pending" | "paid" | "cancelled";

export const CURRENCIES: readonly string[] = ["UAH", "EUR", "USD", "PLN"];

export interface Participant {
  id: string;
  name: string;
}

export interface ExpenseShare {
  participantId: string;
  amount: number;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  currency: string;
  paidBy: string;
  splitMode: SplitMode;
  shares: ExpenseShare[];
  amountBase: number;
  quantity?: number;
  is_daily?: boolean;
  days_count?: number;
  category?: string;
}

export interface TripInput {
  id: string;
  title: string;
  currency: string;
  travelers?: number;
  participants: Participant[];
  expenses: Expense[];
}

export interface Balance {
  participantId: string;
  name: string;
  paidTotal: number;
  totalShare: number;
  net: number;
  selfShare: number;
}

export interface CalculatedSettlement {
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
}

export interface SettlementInput {
  tripId: string;
  fromParticipantId: string;
  toParticipantId: string;
  amount: number;
  currency: string;
  status?: SettlementStatus;
}

export interface Settlement extends SettlementInput {
  id: string;
  paidAt?: string | null;
  createdAt: string;
}

export interface TripBalancesResult {
  tripId: string;
  currency: string;
  balances: Balance[];
  settlements: CalculatedSettlement[];
}

export interface PaginatedTrips {
  items: TripInput[];
  total: number;
}

export interface AppError extends Error {
  status?: number;
}
