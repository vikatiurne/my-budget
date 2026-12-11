export interface Transaction {
  id: string;
  type: "expense" | "income";
  title: string;
  category: string;
  categoryId?: string;
  categoryIcon: string;
  amount: number;
  date: string;
  note?: string;
  savingsFlow?: "deposit" | "withdrawal" | null;
  travelId?: string;
}

export interface DailyChartPoint {
  day: string;
  amount: number;
  isOverLimit: boolean;
}

export interface BudgetData {
  monthlyIncome: number;
  totalIncome: number;
  incomeRecordsTotal: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  currentExpenses: number;
  freePool: number;
  savingsWithdrawnTotal: number;
  daysLeft: number;
  dailyLimit: number;
  month: string;
  transactions: Transaction[];
  operations: Transaction[];
  chartData: DailyChartPoint[];
}

export interface CategoryImpact {
  category: string;
  categoryId?: string;
  categoryIcon: string;
  amount: number;
  percent: number;
  perDay: number;
}
