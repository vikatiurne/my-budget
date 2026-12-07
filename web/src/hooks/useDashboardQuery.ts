import { useAuthContext } from "@/hooks/useAuthContext";
import { IMonthlyDashboardSummary, ErrorResponse } from "@/types/types";
import { currentMonthYear } from "@/utils/currentMonthYear";
import { getDashboard } from "@/utils/api";
import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";

export const useDashboardQuery = () => {
  const { userId } = useAuthContext();
  const { mounth, year } = currentMonthYear();

  return useQuery<IMonthlyDashboardSummary, AxiosError<ErrorResponse>>({
    queryKey: ["dashboard", userId, mounth, year],
    queryFn: () => getDashboard(mounth, year),
    enabled: Boolean(userId),
    retry: false,
  });
};
