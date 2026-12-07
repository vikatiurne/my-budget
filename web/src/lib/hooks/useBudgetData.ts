"use client";

import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createTransaction,
  deleteTransaction,
  getBudget,
  getChartData,
  getTransactions,
  type CreateTransactionPayload,
} from "@/lib/api";
import type { BudgetData, CategoryImpact, Transaction } from "@/lib/types";

export function useBudgetData() {
  const budgetQuery = useQuery({
    queryKey: ["budget"],
    queryFn: getBudget,
  });
  const transactionsQuery = useQuery({
    queryKey: ["transactions"],
    queryFn: getTransactions,
  });
  const chartQuery = useQuery({
    queryKey: ["chart"],
    queryFn: getChartData,
  });

  const transactionsData = transactionsQuery.data;
  const daysLeft = budgetQuery.data?.daysLeft ?? 0;

  const categoryImpact = useMemo<CategoryImpact[]>(() => {
    const grouped = (transactionsData ?? []).reduce<Map<string, CategoryImpact>>((acc, t) => {
      const existing = acc.get(t.category);
      if (existing) {
        existing.amount += t.amount;
      } else {
        acc.set(t.category, {
          category: t.category,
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

    return (
      values
        ?.map((item) => ({
          ...item,
          percent: total > 0 ? Math.round((item.amount / total) * 100) : 0,
          perDay: daysLeft > 0 ? Math.round(item.amount / daysLeft) : 0,
        }))
        .sort((a, b) => b.amount - a.amount) ?? []
    );
  }, [transactionsData, daysLeft]);

  const refetch = async () => {
    await Promise.all([budgetQuery.refetch(), transactionsQuery.refetch(), chartQuery.refetch()]);
  };

  return {
    budget: budgetQuery.data,
    transactions: transactionsData ?? [],
    chartData: chartQuery.data ?? [],
    categoryImpact,
    isLoading: budgetQuery.isLoading || transactionsQuery.isLoading || chartQuery.isLoading,
    isError: budgetQuery.isError || transactionsQuery.isError || chartQuery.isError,
    error: budgetQuery.error ?? transactionsQuery.error ?? chartQuery.error,
    refetch,
  };
}

export function useCreateTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTransactionPayload) => createTransaction(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["chart"] }),
      ]);
      toast.success("Витрату додано");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Не вдалося додати витрату");
    },
  });
}

type DeleteContext = { previous?: Transaction[] };

export function useDeleteTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteTransaction(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["transactions"] });
      const previous = queryClient.getQueryData<Transaction[]>(["transactions"]);
      queryClient.setQueryData<Transaction[]>(["transactions"], (old = []) =>
        old.filter((t) => t.id !== id)
      );
      return { previous } satisfies DeleteContext;
    },
    onError: (error: Error, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["transactions"], context.previous);
      }
      toast.error(error.message || "Не вдалося видалити витрату");
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["transactions"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["chart"] }),
      ]);
      toast.success("Витрату видалено");
    },
  });
}

export type BudgetQueryData = BudgetData;
