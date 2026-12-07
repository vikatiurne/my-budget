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
import remove from "../../../public/images/remove.svg";
import Container from "../containers/Container";
import Loader from "../UI/Loader";
import { AuthModal } from "../auth/AuthModal";

interface BudgetsListProps {
  kind: "monthly" | "trips";
}

const BudgetsList: React.FC<BudgetsListProps> = ({ kind }) => {
  const { isAuth, isLoading: isAuthLoading, userId } = useAuthContext();
  const query = useAllBudgetQuery();
  const { data, isPending, isError } = query;
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { tb, tbg, tm, thome, ta } = useAppTranslation();
  const [authOpen, setAuthOpen] = useState(false);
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
            {visibleBudgets.map((item) => (
              <li
                key={item._id}
                className="flex items-center justify-between gap-4 rounded-lg bg-white p-3 shadow-sm hover:bg-teal-50"
              >
                <Link
                  href={`/${locale}/budget/${item._id}`}
                  className="flex min-w-0 flex-1 items-center justify-between gap-4"
                >
                  <span className="truncate font-medium">{item.name}</span>
                  <span className="shrink-0">{item.budget} ₴</span>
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
            ))}
          </ul>
        )}
      </main>
    </Container>
  );
};

export default BudgetsList;
