"use client";

import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";
import {
  depositSavings,
  getSavingsWallet,
  withdrawSavings,
} from "@/utils/api";
import { useAuthContext } from "@/hooks/useAuthContext";
import type {
  ErrorResponse,
  SavingsDepositPayload,
  SavingsWallet,
} from "@/types/types";

export function useSavingsWallet() {
  const { isAuth, userId } = useAuthContext();

  return useQuery<SavingsWallet, AxiosError<ErrorResponse>>({
    queryKey: ["savings", userId],
    queryFn: getSavingsWallet,
    enabled: isAuth && Boolean(userId),
    retry: false,
  });
}

function invalidateSavingsQueries(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["savings"] }),
    queryClient.invalidateQueries({ queryKey: ["budget"] }),
    queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    queryClient.invalidateQueries({ queryKey: ["incomes"] }),
    queryClient.invalidateQueries({ queryKey: ["expense"] }),
    queryClient.invalidateQueries({ queryKey: ["transactions"] }),
  ]);
}

export function useDepositSavings() {
  const queryClient = useQueryClient();
  const t = useTranslations("Dashboard.savings.toasts");

  return useMutation<
    SavingsWallet,
    AxiosError<ErrorResponse>,
    SavingsDepositPayload
  >({
    mutationFn: depositSavings,
    onSuccess: async () => {
      await invalidateSavingsQueries(queryClient);
      toast.success(t("updated"));
    },
    onError: (error) => {
      const message = error.response?.data?.message;
      toast.error(typeof message === "string" ? message : t("updateError"));
    },
  });
}

export function useWithdrawSavings(month: string) {
  const queryClient = useQueryClient();
  const t = useTranslations("Dashboard.savings.toasts");

  return useMutation<SavingsWallet, AxiosError<ErrorResponse>, number>({
    mutationFn: (amount) => withdrawSavings({ amount, month }),
    onSuccess: async () => {
      await invalidateSavingsQueries(queryClient);
      toast.success(t("withdrawn"));
    },
    onError: (error) => {
      const message = error.response?.data?.message;
      toast.error(typeof message === "string" ? message : t("withdrawError"));
    },
  });
}
