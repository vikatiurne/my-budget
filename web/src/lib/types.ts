export interface Transaction {
  id: string;
  title: string;
  category: string;
  categoryIcon: string;
  amount: number;
  date: string;
}

export interface DailyChartPoint {
  day: string;
  amount: number;
  isOverLimit: boolean;
}

export interface BudgetData {
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  currentExpenses: number;
  freePool: number;
  daysLeft: number;
  dailyLimit: number;
  transactions: Transaction[];
  chartData: DailyChartPoint[];
}

export interface CategoryImpact {
  category: string;
  categoryIcon: string;
  amount: number;
  percent: number;
  perDay: number;
}
