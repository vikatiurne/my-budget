import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { getBudget } from "@/utils/api";
import { getPreviousMonthYear } from "@/utils/date";
import { useAuthContext } from "./useAuthContext";
import type { ErrorResponse, IBudgetUpdate } from "@/types/types";

export function usePreviousBudgetQuery(enabled = true) {
  const { userId } = useAuthContext();
  const previous = getPreviousMonthYear();

  return useQuery<IBudgetUpdate[], AxiosError<ErrorResponse>>({
    queryKey: ["budget", userId, previous.mounth, previous.year],
    queryFn: () => getBudget(userId, previous.mounth, previous.year),
    enabled: enabled && Boolean(userId),
    retry: false,
  });
}
