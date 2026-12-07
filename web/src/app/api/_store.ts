import type { BudgetData, DailyChartPoint, Transaction } from "@/lib/types";

export type BudgetStore = {
  budget: Omit<BudgetData, "transactions" | "chartData">;
  transactions: Transaction[];
  chartData: DailyChartPoint[];
};

const initialStore: BudgetStore = {
  budget: {
    monthlyIncome: 68000,
    fixedExpenses: 19500,
    travelGoal: 10000,
    currentExpenses: 2130,
    freePool: 36370,
    daysLeft: 24,
    dailyLimit: 1515,
  },
  transactions: [
    { id: "1", title: "Сільпо — продукти та фрукти", category: "Продукти", categoryIcon: "🛒", amount: 890, date: "2026-12-07T10:15:00" },
    { id: "2", title: "Кав'ярня біля офісу", category: "Кафе та кава", categoryIcon: "☕", amount: 165, date: "2026-12-07T08:40:00" },
    { id: "3", title: "Метро та таксі", category: "Транспорт", categoryIcon: "🚕", amount: 340, date: "2026-12-06T18:50:00" },
    { id: "4", title: "Засоби для дому", category: "Дім та побут", categoryIcon: "🏠", amount: 420, date: "2026-12-05T15:20:00" },
    { id: "5", title: "Квиток на виставку", category: "Дозвілля", categoryIcon: "🎟", amount: 315, date: "2026-12-04T19:10:00" },
  ],
  chartData: [
    { day: "24", amount: 800, isOverLimit: false },
    { day: "25", amount: 1400, isOverLimit: false },
    { day: "26", amount: 600, isOverLimit: false },
    { day: "27", amount: 1800, isOverLimit: true },
    { day: "28", amount: 1100, isOverLimit: false },
    { day: "29", amount: 300, isOverLimit: false },
    { day: "30", amount: 1300, isOverLimit: false },
    { day: "01", amount: 1600, isOverLimit: true },
    { day: "02", amount: 700, isOverLimit: false },
    { day: "03", amount: 1200, isOverLimit: false },
    { day: "04", amount: 500, isOverLimit: false },
    { day: "05", amount: 1700, isOverLimit: true },
    { day: "06", amount: 900, isOverLimit: false },
    { day: "Сьог.", amount: 1200, isOverLimit: false },
  ],
};

function cloneStore(): BudgetStore {
  return JSON.parse(JSON.stringify(initialStore)) as BudgetStore;
}

declare global {
  var __budgetStore: BudgetStore | undefined;
}

export function getStore(): BudgetStore {
  if (!globalThis.__budgetStore) {
    globalThis.__budgetStore = cloneStore();
  }
  return globalThis.__budgetStore;
}
