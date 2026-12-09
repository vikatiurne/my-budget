"use client";

import { useState } from "react";
import { useAllBudgetQuery } from "@/hooks/useAllBudgetsQuery";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { IBudgetUpdate } from "@/types/types";
import { deleteBudget } from "@/utils/api";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import Link from "next/link";
import Image from "next/image";
import React from "react";
import { ChevronDown } from "lucide-react";
import remove from "../../../public/images/remove.svg";
import { formatCurrency } from "@/lib/format";
import { getMonthName } from "@/utils/date";
import Container from "../containers/Container";
import Loader from "../UI/Loader";
import { Badge } from "../UI/badge";
import { AuthModal } from "../auth/AuthModal";

interface BudgetsListProps {
  kind: "monthly" | "trips";
}

function getBudgetIncome(item: IBudgetUpdate): number {
  if (item.income && item.income > 0) return item.income;
  if (item.monthly_income && item.monthly_income > 0) {
    return item.monthly_income;
  }
  return 0;
}

function getObligatoryTotal(item: IBudgetUpdate): number {
  const total = (item.obligatory_expenses ?? []).reduce(
    (sum, expense) => sum + expense.amount,
    0
  );
  return total > 0 ? total : item.fixed_expenses ?? 0;
}

function getFreePool(item: IBudgetUpdate): number {
  return item.free_pool || item.budget;
}

function getMonthlyLabel(item: IBudgetUpdate, locale: string): string {
  const [yearFromMonth, monthFromMonth] = (item.month ?? "").split("-");
  const month = Number(monthFromMonth ?? item.date?.mounth);
  const year = yearFromMonth || item.date?.year;

  if (Number.isFinite(month) && month >= 1 && month <= 12 && year) {
    return `${getMonthName(month - 1, locale)} ${year}`;
  }

  return item.name;
}

const BudgetsList: React.FC<BudgetsListProps> = ({ kind }) => {
  const { isAuth, isLoading: isAuthLoading, userId } = useAuthContext();
  const query = useAllBudgetQuery();
  const { data, isPending, isError } = query;
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { tb, tbg, tm, thome, ta } = useAppTranslation();
  const [authOpen, setAuthOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const queryKey = ["budgets", userId];

  const deleteBudgetMutation = useMutation({
    mutationFn: (id: string) => deleteBudget(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const previousBudgets =
        queryClient.getQueryData<IBudgetUpdate[]>(queryKey);
      if (previousBudgets) {
        queryClient.setQueryData(
          queryKey,
          previousBudgets.filter((item) => item._id !== id)
        );
      }
      return { previousBudgets };
    },
    onError: (_error, _id, context) => {
      if (context?.previousBudgets) {
        queryClient.setQueryData(queryKey, context.previousBudgets);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  if (isAuthLoading) {
    return (
      <Container>
        <p className="py-8 text-center">{tm("loading")}</p>
      </Container>
    );
  }

  if (!isAuth) {
    return (
      <Container>
        <p className="py-8 text-center">
          {tbg("signInRequired")}{" "}
          <button className="text-teal-700 underline" onClick={() => setAuthOpen(true)}>
            {tb("signIn")}
          </button>
        </p>
        <AuthModal
          open={authOpen}
          onOpenChange={setAuthOpen}
          contextMessage={kind === "monthly" ? ta("monthlyBudgetAuthMessage") : ta("saveDataAuthMessage")}
          redirectTo={kind === "monthly" ? `/${locale}/budgetlist` : `/${locale}/trips`}
        />
      </Container>
    );
  }

  if (isPending) {
    return (
      <Container>
        <p className="py-4 text-center">
          {tm("loading")}
          {tm("getBudgetList")}
        </p>
        <Loader loading={isPending} size={150} />
      </Container>
    );
  }

  const visibleBudgets = (data ?? []).filter((item) =>
    kind === "monthly"
      ? item.name.startsWith("monthly budget:")
      : !item.name.startsWith("monthly budget:")
  );
  const title = kind === "monthly" ? tbg("budgetList") : thome("trips");
  const emptyMessage =
    kind === "monthly" ? tbg("noBudgets") : thome("noTrips");

  return (
    <Container>
      <main className="py-6">
        <h1 className="mb-5 text-center text-2xl font-bold">{title}</h1>
        {isError ? (
          <p className="text-center text-red-700">{tm("budgetLoadError")}</p>
        ) : visibleBudgets.length === 0 ? (
          <p className="text-center text-gray-600">{emptyMessage}</p>
        ) : (
          <ul className="mx-auto flex max-w-3xl flex-col gap-2">
            {visibleBudgets.map((item) => {
              if (kind === "trips") {
                return (
                  <li
                    key={item._id}
                    className="flex items-center justify-between gap-4 rounded-lg bg-white p-3 shadow-sm hover:bg-teal-50"
                  >
                    <Link
                      href={`/${locale}/budget/${item._id}`}
                      className="flex min-w-0 flex-1 items-center justify-between gap-4"
                    >
                      <span className="truncate font-medium">{item.name}</span>
                      <span className="shrink-0">
                        {formatCurrency(item.budget)}
                      </span>
                    </Link>
                    <button
                      type="button"
                      aria-label={`${tb("delete")} ${item.name}`}
                      disabled={deleteBudgetMutation.isPending}
                      onClick={() => deleteBudgetMutation.mutate(item._id)}
                      className="shrink-0 disabled:opacity-50"
                    >
                      <Image src={remove} alt="" className="h-4 w-4" />
                    </button>
                  </li>
                );
              }

              const isExpanded = expandedId === item._id;
              const monthlyLabel = getMonthlyLabel(item, locale);
              const obligatory = item.obligatory_expenses ?? [];

              return (
                <li
                  key={item._id}
                  className="overflow-hidden rounded-xl bg-white shadow-sm"
                >
                  <div className="flex items-center gap-2 p-3">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-label={`${tbg("details")} ${monthlyLabel}`}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : item._id)
                      }
                      className="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-lg px-1 py-1 text-left transition hover:bg-teal-50 sm:px-2"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-foreground">
                          {monthlyLabel}
                        </span>
                        <span className="mt-1 block text-sm text-muted-foreground">
                          {tbg("freePool")}:{" "}
                          {formatCurrency(getFreePool(item))}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2 text-sm font-medium text-foreground">
                        {formatCurrency(item.daily_limit ?? 0)}
                        <span className="text-muted-foreground">
                          {tbg("perDay")}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 text-muted-foreground transition-transform ${
                            isExpanded ? "rotate-180" : ""
                          }`}
                        />
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`${tb("delete")} ${monthlyLabel}`}
                      disabled={deleteBudgetMutation.isPending}
                      onClick={() => deleteBudgetMutation.mutate(item._id)}
                      className="shrink-0 disabled:opacity-50"
                    >
                      <Image src={remove} alt="" className="h-4 w-4" />
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="border-t border-border px-4 pb-4 pt-3">
                      <dl className="grid gap-2 sm:grid-cols-2">
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                          <dt className="text-muted-foreground">
                            {tbg("income")}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {formatCurrency(getBudgetIncome(item))}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                          <dt className="text-muted-foreground">
                            {tbg("obligatoryExpenses")}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {formatCurrency(getObligatoryTotal(item))}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                          <dt className="text-muted-foreground">
                            {tbg("savings")}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {formatCurrency(item.savings_goal ?? 0)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                          <dt className="text-muted-foreground">
                            {tbg("travelGoal")}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {formatCurrency(item.travel_goal ?? 0)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                          <dt className="text-muted-foreground">
                            {tbg("freePool")}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {formatCurrency(getFreePool(item))}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/50 px-3 py-2 text-sm">
                          <dt className="text-muted-foreground">
                            {tbg("dailyLimit")}
                          </dt>
                          <dd className="font-semibold text-foreground">
                            {formatCurrency(item.daily_limit ?? 0)}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {tbg("obligatoryExpenses")}
                        </p>
                        {obligatory.length > 0 ? (
                          <div className="mt-2 flex flex-wrap gap-2">
                            {obligatory.map((expense, index) => (
                              <Badge
                                key={`${expense.name}-${index}`}
                                variant="muted"
                                className="border border-border bg-white"
                              >
                                <span>{expense.name}</span>
                                <span className="text-muted-foreground">
                                  · {formatCurrency(expense.amount)}
                                </span>
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 text-sm text-muted-foreground">
                            {tbg("noObligatoryExpenses")}
                          </p>
                        )}
                      </div>

                      <Link
                        href={`/${locale}/budget/${item._id}`}
                        className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                      >
                        {tbg("openDashboard")}
                      </Link>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </Container>
  );
};

export default BudgetsList;
