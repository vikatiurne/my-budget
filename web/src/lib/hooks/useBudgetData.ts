"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { createExpense, deleteExpense, getDashboard, getExpenses } from "@/utils/api";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useBudgetQuery } from "@/hooks/useBudgetQuery";
import { useIncomes } from "@/lib/hooks/useIncomes";
import {
  getCategoryByLabel,
  getIncomeCategoryByLabel,
} from "@/lib/categories";
import { currentMonthYear } from "@/utils/currentMonthYear";
import { getDaysLeftInMonth } from "@/utils/date";
import type { BudgetData, CategoryImpact, DailyChartPoint, Transaction } from "@/lib/types";
import type { IExpense, IncomeRecord } from "@/types/types";

function parseCategory(title: string): {
  category: string;
  categoryId: string;
  categoryIcon: string;
  name: string;
} {
  const match = title.match(/^([^(]+?)(?:\s*\((.+)\))?$/);
  const rawCategory = match?.[1]?.trim() ?? title;
  const note = match?.[2]?.trim();
  const known = getCategoryByLabel(rawCategory);
  return {
    category: known?.label ?? "Інше",
    categoryId: known?.id ?? "other",
    categoryIcon: known?.icon ?? "MoreHorizontal",
    name: note || rawCategory,
  };
}

function mapExpense(expense: IExpense & { createdAt?: string }): Transaction {
  const parsed = parseCategory(expense.title);
  return {
    id: expense._id,
    type: "expense",
    title: parsed.name,
    category: parsed.category,
    categoryId: parsed.categoryId,
    categoryIcon: parsed.categoryIcon,
    amount: expense.price,
    date: expense.createdAt ?? new Date().toISOString(),
    travelId: expense.travel_id,
  };
}

function mapIncome(income: IncomeRecord): Transaction {
  const known = getIncomeCategoryByLabel(income.source);
  const savingsFlow = income.savings_flow ?? null;
  return {
    id: income._id,
    type: "income",
    title: income.note || income.title,
    category:
      savingsFlow === "withdrawal"
        ? "Із заощаджень"
        : savingsFlow === "deposit"
          ? "Заощадження"
          : known?.label ?? "Інше",
    categoryId:
      savingsFlow === "withdrawal"
        ? "savings_withdrawal"
        : savingsFlow === "deposit"
          ? "savings_deposit"
          : known?.id ?? "other_income",
    categoryIcon: savingsFlow ? "PiggyBank" : known?.icon ?? "MoreHorizontal",
    amount: income.amount ?? income.price,
    date: income.date || income.createdAt || new Date().toISOString(),
    note: income.note,
    savingsFlow,
  };
}

function getMonthRange() {
  const { mounth, year } = currentMonthYear();
  const monthIndex = Number(mounth) - 1;
  const y = Number(year);
  const from = new Date(Date.UTC(y, monthIndex, 1, 0, 0, 0, 0));
  const till = new Date(Date.UTC(y, monthIndex + 1, 1, 0, 0, 0, 0));
  return { from, till, mounth, year };
}

function buildChartData(expenses: Array<IExpense & { createdAt?: string }>, dailyLimit: number): DailyChartPoint[] {
  const now = new Date();
  const days: DailyChartPoint[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const amount = expenses.reduce((sum, e) => {
      const dt = e.createdAt ? new Date(e.createdAt) : null;
      if (!dt) return sum;
      const k = `${dt.getFullYear()}-${dt.getMonth()}-${dt.getDate()}`;
      return k === key ? sum + e.price : sum;
    }, 0);
    days.push({
      day: i === 0 ? "today" : String(d.getDate()).padStart(2, "0"),
      amount,
      isOverLimit: dailyLimit > 0 ? amount > dailyLimit : false,
    });
  }
  return days;
}

export function useBudgetData() {
  const { userId } = useAuthContext();
  const { from, till, mounth, year } = getMonthRange();
  const budgetQuery = useBudgetQuery();
  const budgetId = budgetQuery.data?.[0]?._id ?? "";

  const dashboardQuery = useQuery({
    queryKey: ["dashboard", userId, mounth, year],
    queryFn: () => getDashboard(mounth, year),
    enabled: Boolean(userId),
    retry: false,
  });

  const expensesQuery = useQuery({
    queryKey: ["expense", budgetId, from.toISOString(), till.toISOString(), 1, 200],
    queryFn: () => getExpenses(budgetId, from.toISOString(), till.toISOString(), 1, 200),
    enabled: Boolean(budgetId),
    retry: false,
  });

  const expensesData = expensesQuery.data?.items as Array<IExpense & { createdAt?: string }> | undefined;
  const month = `${year}-${mounth.padStart(2, "0")}`;
  const incomesQuery = useIncomes(month);
  const incomeRecords = useMemo(
    () => incomesQuery.data ?? [],
    [incomesQuery.data]
  );
  const daysLeft = getDaysLeftInMonth();

  const budget = useMemo<BudgetData | null>(() => {
    const dashboard = dashboardQuery.data;
    const budgetRecord = budgetQuery.data?.[0];
    if (!dashboard || !budgetRecord) return null;

    const expenses = expensesData ?? [];
    const incomeRecordsTotal =
      dashboard.incomeRecordsTotal ??
      dashboard.incomeTotal ??
      incomeRecords.reduce(
        (sum, item) =>
          item.savings_flow === "deposit"
            ? sum
            : sum + (item.amount ?? item.price),
        0
      );
    const totalIncome =
      dashboard.totalIncome ??
      dashboard.monthlyIncome ??
      dashboard.incomeTotal ??
      incomeRecordsTotal;
    const monthlyIncome = totalIncome;
    const currentExpenses = dashboard.expenseTotal;
    const fixedExpenses = dashboard.fixedExpenses ?? 0;
    const savingsGoal = dashboard.savingsGoal ?? 0;
    const travelGoal = dashboard.travelGoal ?? 0;
    const freePool = Math.max(
      0,
      dashboard.freePool ??
        totalIncome - fixedExpenses - savingsGoal - travelGoal - currentExpenses
    );
    const dailyLimit = daysLeft > 0 ? Math.floor(freePool / daysLeft) : 0;
    const savingsWithdrawnTotal =
      dashboard.savingsWithdrawnTotal ??
      incomeRecords.reduce(
        (sum, item) =>
          item.savings_flow === "withdrawal"
            ? sum + (item.amount ?? item.price)
            : sum,
        0
      );
    const transactions = expenses.map(mapExpense);
    const incomeTransactions = incomeRecords.map(mapIncome);
    const operations = [...transactions, ...incomeTransactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    const chartData = buildChartData(expenses, dailyLimit);

    return {
      monthlyIncome,
      totalIncome,
      incomeRecordsTotal,
      fixedExpenses,
      savingsGoal,
      travelGoal,
      currentExpenses,
      freePool,
      savingsWithdrawnTotal,
      daysLeft,
      dailyLimit,
      month,
      transactions,
      operations,
      chartData,
    };
  }, [
    dashboardQuery.data,
    budgetQuery.data,
    expensesData,
    incomeRecords,
    daysLeft,
    month,
  ]);

  const categoryImpact = useMemo<CategoryImpact[]>(() => {
    const items = budget?.transactions ?? [];
    const grouped = items.reduce<Map<string, CategoryImpact>>((acc, t) => {
      const existing = acc.get(t.category);
      if (existing) {
        existing.amount += t.amount;
      } else {
        acc.set(t.category, {
          category: t.category,
          categoryId: t.categoryId,
          categoryIcon: t.categoryIcon,
          amount: t.amount,
          percent: 0,
          perDay: 0,
        });
      }
      return acc;
    }, new Map<string, CategoryImpact>());

    const values = Array.from(grouped.values());
    const total = values.reduce((sum, item) => sum + item.amount, 0);
    return values
      .map((item) => ({
        ...item,
        percent: total > 0 ? Math.round((item.amount / total) * 100) : 0,
        perDay: daysLeft > 0 ? Math.round(item.amount / daysLeft) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [budget?.transactions, daysLeft]);

  const refetch = async () => {
    await Promise.all([
      dashboardQuery.refetch(),
      budgetQuery.refetch(),
      expensesQuery.refetch(),
      incomesQuery.refetch(),
    ]);
  };

  return {
    budget,
    budgetId,
    hasBudget: dashboardQuery.data?.hasBudget ?? false,
    transactions: budget?.transactions ?? [],
    operations: budget?.operations ?? [],
    chartData: budget?.chartData ?? [],
    categoryImpact,
    isLoading:
      dashboardQuery.isLoading ||
      budgetQuery.isLoading ||
      (Boolean(budgetId) && expensesQuery.isLoading) ||
      (Boolean(budgetId) && incomesQuery.isLoading),
    isError: dashboardQuery.isError || budgetQuery.isError || expensesQuery.isError,
    error: dashboardQuery.error ?? budgetQuery.error ?? expensesQuery.error,
    refetch,
  };
}

export type CreateTransactionPayload = {
  amount: number;
  category: string;
  categoryIcon: string;
  note: string;
};

export function useCreateTransaction(budgetId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("Dashboard.toasts");

  return useMutation({
    mutationFn: (payload: CreateTransactionPayload) =>
      createExpense({
        _id: "",
        budget_id: budgetId,
        title: payload.note ? `${payload.category} (${payload.note})` : payload.category,
        price: payload.amount,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["expense", budgetId] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
      ]);
      toast.success(t("expenseAdded"));
    },
    onError: (error: unknown) => {
      const message = error instanceof AxiosError ? error.response?.data?.message : undefined;
      toast.error(
        typeof message === "string" ? message : t("expenseAddError")
      );
    },
  });
}

export function useDeleteTransaction(budgetId: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("Dashboard.toasts");

  return useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["expense", budgetId] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
      ]);
      toast.success(t("expenseDeleted"));
    },
    onError: (error: unknown) => {
      const message = error instanceof AxiosError ? error.response?.data?.message : undefined;
      toast.error(
        typeof message === "string" ? message : t("expenseDeleteError")
      );
    },
  });
}
