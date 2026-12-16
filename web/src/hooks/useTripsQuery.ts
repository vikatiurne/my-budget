import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { getList } from "@/utils/api";
import { useAuthContext } from "./useAuthContext";
import type { ErrorResponse, ICalculationInfo } from "@/types/types";

export function useTripsQuery(enabled = true) {
  const { isAuth, userId } = useAuthContext();

  return useQuery<ICalculationInfo[], AxiosError<ErrorResponse>>({
    queryKey: ["calculations", userId],
    queryFn: getList,
    enabled: enabled && isAuth && Boolean(userId),
    retry: false,
  });
}
