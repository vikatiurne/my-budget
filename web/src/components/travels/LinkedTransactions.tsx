"use client";

import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { getExpensesByTravel } from "@/utils/api";
import type { ErrorResponse, IExpense } from "@/types/types";
import { LinkedTransactionsList } from "./LinkedTransactionsList";

interface LinkedTransactionsProps {
  tripId: string;
}

export function LinkedTransactions({ tripId }: LinkedTransactionsProps) {
  const query = useQuery<IExpense[], AxiosError<ErrorResponse>>({
    queryKey: ["travelExpenses", tripId],
    queryFn: () => getExpensesByTravel(tripId),
    retry: false,
  });

  return (
    <LinkedTransactionsList
      expenses={query.data ?? []}
      isLoading={query.isPending}
    />
  );
}
