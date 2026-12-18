export interface AuthCredentials {
  name?: string;
  email: string;
  password: string;
}
export interface AuthUser {
  _id: string;
  name: string;
  email: string;
  image?: string | null;
}
export interface IDate {
  mounth: string;
  year: string;
}
export interface Income {
  _id?: string;
  budget_id: string;
  title: string;
  price: number;
  user_id?: string;
  source?: string;
  note?: string;
  month?: string;
  date?: string | Date;
  savings_flow?: "deposit" | "withdrawal" | null;
  createdAt?: string;
}

export interface IncomeRecord {
  _id: string;
  budget_id: string;
  title: string;
  price: number;
  amount?: number;
  source?: string;
  note?: string;
  month?: string;
  date?: string;
  savings_flow?: "deposit" | "withdrawal" | null;
  createdAt?: string;
}

export interface CreateIncomePayload {
  amount: number;
  source: string;
  note?: string;
  month: string;
  date?: string;
  budget_id?: string;
  toSavings?: boolean;
}

export interface SavingsWallet {
  balance: number;
}

export interface SavingsDepositPayload {
  amount: number;
  type: "add" | "set";
}

export interface SavingsWithdrawPayload {
  amount: number;
  month: string;
}
export interface IObligatoryExpense {
  name: string;
  amount: number;
}

export interface IBudget {
  name: string;
  budget: number;
  month?: string;
  income?: number;
  monthly_income?: number;
  obligatory_expenses?: IObligatoryExpense[];
  fixed_expenses?: number;
  savings_goal?: number;
  travel_goal?: number;
  free_pool?: number;
  daily_limit?: number;
  user_id: string;
  date: IDate;
  createdAt?: Date;
}

export interface IBudgetUpdate extends IBudget {
  _id: string;
  incomesum: number;
}
export interface IExpense {
  _id: string;
  title: string;
  price: number;
  budget_id: string;
  travel_id?: string;
  createdAt?: string;
}

export interface IDashboardTransaction {
  id: string;
  type: "expense" | "income";
  title: string;
  amount: number;
  createdAt: string;
}

export interface IMonthlyDashboardSummary {
  hasBudget: boolean;
  currentBalance: number | null;
  incomeTotal: number;
  incomeRecordsTotal?: number;
  totalIncome?: number;
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  expenseTotal: number;
  freePool?: number;
  savingsWithdrawnTotal?: number;
  recentTransactions: IDashboardTransaction[];
}

export interface ErrorResponse {
  message: string;
}

export interface ITransport {
  typeofTransport: string;
  price: string | null;
}

export interface IAccommodation {
  nameHotel: string;
  price: string | null;
  qtypeople: string;
}
export interface IGreenCard {
  price: string | null;
  qtypeople: string;
}
export interface IRoadTax {
  country: string;
  price: string | null;
  qtypeople: string;
}
export interface ISightseeing {
  landmark: string;
  price: string | null;
}
export interface IFoodOptions {
  eateries: string;
  price: string | null;
}
export interface IActivities {
  typeofActivities: string;
  price: string | null;
  qty: string;
}

export interface ITravelFields {
  accommodation: IAccommodation[];
  transport: ITransport[];
  payroad?: IRoadTax[];
  sightseeing?: ISightseeing[];
  foodOptions?: IFoodOptions[];
}

export interface ITravelCosts extends ITravelFields {
  _id?: string;
  title: string;
  greencard?: string;
  qtypeople?: string;
  healthInsurance?: string;
  typeofActivities?: string;
  price?: string;
  qty?: string;
  twosides: boolean;
  extra?: string;
  total: number;
  budget_id?: string;
  user_id?: string;
}

export interface ITravel {
  title: string;
  budget_id?: string;
  user_id?: string;
  accommodationCost: number;
  transportCost: number;
  greencardCost: number;
  healthInsuranceCost: number;
  roadTaxCost: number;
  sightseeingCost: number;
  foodCost: number;
  activitiesCost: number;
  extra: number;
  total: number;
}

export interface IMetrics {
  distance: number;
  mileage: number;
  price: number;
  qtypeople: number;
}

export interface Participant {
  id: string;
  name: string;
}

export interface Settlement {
  id: string;
  from: Participant;
  to: Participant;
  amount: number;
  currency: string;
  status: "pending" | "paid";
  created_at?: string;
}

export type TravelStatus = "dream" | "planned" | "completed";

export interface ICalculationInfo {
  _id: string;
  title: string;
  total: number;
  travelers?: number;
  days?: number;
  currency?: string;
  participants?: Participant[];
  total_amount?: number;
  whole_total?: number;
  personal_total?: number;
  status?: TravelStatus;
  planned_month?: string;
  pending_amount?: number;
  linked_budget_id?: string;
  expenses?: ITravelExpense[];
  created_at?: string;
}

export type TravelShareAccess = "summary" | "shared" | "full";

export interface ITravelSharedLink {
  token: string;
  access: TravelShareAccess;
  allow_add_expenses: boolean;
  expires_at: string | null;
  created_at: string | null;
}

export interface ITravelExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  quantity: number;
  is_daily: boolean;
  days_count: number;
  currency: string;
  split_type: "shared" | "individual";
  created_by?: "owner" | "guest";
  guest_id?: string;
  guest_name?: string;
  is_published?: boolean;
  is_deleted?: boolean;
  delete_published?: boolean;
  created_at?: string;
}

export interface ISharedCategoryTotal {
  category: string;
  amount: number;
  share: number;
}

export interface ISharedLinkedTransaction {
  _id: string;
  title: string;
  price: number;
  createdAt?: string;
}

export interface ISharedTravel {
  _id: string;
  title: string;
  total: number;
  total_amount?: number;
  whole_total?: number;
  personal_total?: number;
  travelers?: number;
  days?: number;
  currency?: string;
  status?: TravelStatus;
  planned_month?: string;
  created_at?: string;
  access: TravelShareAccess;
  allow_add_expenses: boolean;
  expires_at: string | null;
  category_totals: ISharedCategoryTotal[];
  expenses?: ITravelExpense[];
  linked_transactions?: ISharedLinkedTransaction[];
  has_guest_changes: boolean;
  has_published_changes: boolean;
  has_unpublished_changes: boolean;
}

export interface ISaveTravelPayload {
  title: string;
  travelers: number;
  days: number;
  currency: string;
  participants?: Participant[];
  total_amount: number;
  total: number;
  personal_total: number;
  expenses: ITravelExpense[];
}

export interface ITravelCalculation {
  _id: string;
  title: string;
  travelers?: number;
  days?: number;
  currency?: string;
  participants?: Participant[];
  total_amount?: number;
  total: number;
  personal_total?: number;
  expenses?: ITravelExpense[];
  status?: TravelStatus;
  planned_month?: string;
  pending_amount?: number;
  linked_budget_id?: string;
  created_at?: string;
  shared_links?: ITravelSharedLink[];
}

export interface TravelMetaPayload {
  status?: TravelStatus;
  planned_month?: string | null;
  pending_amount?: number | null;
  linked_budget_id?: string | null;
}

export interface TotalValueField {
  field: string;
  totalField: string;
}
