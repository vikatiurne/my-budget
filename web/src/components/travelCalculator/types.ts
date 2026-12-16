import type { CategoryDef, CategoryKey } from "./categories";
import type { Currency } from "./currency";

export type SplitType = "shared" | "individual";

export type CalculatorMode = "create" | "view" | "edit";

export interface FuelDetails {
  distance: number;
  mileage: number;
  price: number;
  roundTrip: boolean;
}

export interface FuelComputation {
  oneWay: number;
  mileage: number;
  price: number;
  effectiveDistance: number;
  liters: number;
  cost: number;
}

export interface Expense {
  id: string;
  title: string;
  category: CategoryKey;
  amount: number;
  currency: Currency;
  splitType: SplitType;
  quantity: number;
  isDaily: boolean;
  daysCount: number;
  fuel?: FuelDetails;
  createdBy?: "owner" | "guest";
  guestId?: string;
  guestName?: string;
  createdAt?: string;
}

export interface ActiveCategory extends CategoryDef {
  amount: number;
  share: number;
}
