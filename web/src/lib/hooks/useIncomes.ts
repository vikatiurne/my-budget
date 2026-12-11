"use client";

import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  createIncomeRecord,
  deleteIncomeRecord,
  getIncomesByMonth,
} from "@/utils/api";
import { useAuthContext } from "@/hooks/useAuthContext";
import type {
  CreateIncomePayload,
  ErrorResponse,
  IncomeRecord,
} from "@/types/types";

export function useIncomes(month: string) {
  const { isAuth, userId } = useAuthContext();

  return useQuery<IncomeRecord[], AxiosError<ErrorResponse>>({
    queryKey: ["incomes", userId, month],
    queryFn: () => getIncomesByMonth(month),
    enabled: isAuth && Boolean(userId) && Boolean(month),
    retry: false,
  });
}

function invalidateIncomeQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["budget"] }),
    queryClient.invalidateQueries({ queryKey: ["incomes"] }),
    queryClient.invalidateQueries({ queryKey: ["transactions"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["expense"] }),
    queryClient.invalidateQueries({ queryKey: ["savings"] }),
  ]);
}

export function useCreateIncome(month: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("Dashboard.toasts");

  return useMutation<
    IncomeRecord[],
    AxiosError<ErrorResponse>,
    CreateIncomePayload
  >({
    mutationFn: (payload) =>
      createIncomeRecord({
        ...payload,
        month: payload.month || month,
        date: payload.date ?? new Date().toISOString(),
      }),
    onSuccess: async (_data, variables) => {
      await invalidateIncomeQueries(queryClient);
      toast.success(
        variables.toSavings ? t("savingsIncomeAdded") : t("incomeAdded")
      );
    },
    onError: (error) => {
      const message = error.response?.data?.message;
      toast.error(
        typeof message === "string" ? message : t("incomeAddError")
      );
    },
  });
}

export function useDeleteIncome() {
  const queryClient = useQueryClient();
  const t = useTranslations("Dashboard.toasts");

  return useMutation<
    { id: string; budgetId: string },
    AxiosError<ErrorResponse>,
    string
  >({
    mutationFn: (id) => deleteIncomeRecord(id),
    onSuccess: async () => {
      await invalidateIncomeQueries(queryClient);
      toast.success(t("incomeDeleted"));
    },
    onError: (error) => {
      const message = error.response?.data?.message;
      toast.error(
        typeof message === "string" ? message : t("incomeDeleteError")
      );
    },
  });
}
