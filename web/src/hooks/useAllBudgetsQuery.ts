import { getBudgets } from "@/utils/api";
import { useAuthContext } from "./useAuthContext";
import { useQuery } from "@tanstack/react-query";
import { ErrorResponse, IBudgetUpdate } from "@/types/types";
import { AxiosError } from "axios";

const useAllBudgetsQueryOptions = () => {
  const { userId, isAuth } = useAuthContext();

  return {
    queryKey: ["budgets", userId],
    queryFn: () => getBudgets(userId),
    enabled: Boolean(userId) && isAuth,
    retry: false,
  };
};

export const useAllBudgetQuery = () =>
  useQuery<IBudgetUpdate[], AxiosError<ErrorResponse>>(
    useAllBudgetsQueryOptions()
  );
