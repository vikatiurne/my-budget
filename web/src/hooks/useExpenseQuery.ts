import { getExpenses } from "@/utils/api";
import { useQuery, type Query } from "@tanstack/react-query";
import { ErrorResponse, IExpense } from "@/types/types";
import { AxiosError } from "axios";

export const EXPENSES_PAGE_SIZE = 50;

type ExpensePage = { items: IExpense[]; hasMore: boolean };

const useExpenseQueryOptions = (
  budgetId: string,
  fromDate: Date,
  tillDate: Date,
  page: number
) => {
  const from = fromDate.toISOString();
  const till = tillDate.toISOString();

  return {
    queryKey: ["expense", budgetId, from, till, page, EXPENSES_PAGE_SIZE],
    queryFn: () =>
      getExpenses(budgetId, from, till, page, EXPENSES_PAGE_SIZE),
    placeholderData: (
      previousData: ExpensePage | undefined,
      previousQuery: Query<ExpensePage, AxiosError<ErrorResponse>> | undefined
    ) =>
      previousQuery?.queryKey[1] === budgetId &&
      previousQuery.queryKey[2] === from &&
      previousQuery.queryKey[3] === till
        ? previousData
        : undefined,
  };
};

export const useExpenseQuery = (
  budgetId: string,
  fromDate: Date,
  tillDate: Date,
  page: number
) =>
  useQuery<ExpensePage, AxiosError<ErrorResponse>>(
    useExpenseQueryOptions(budgetId, fromDate, tillDate, page)
  );
