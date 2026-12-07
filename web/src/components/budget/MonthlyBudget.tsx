"use client";
import React from "react";
import { useBudgetQuery } from "@/hooks/useBudgetQuery";
import Container from "../containers/Container";
import BudgetInfo from "./BudgetInfo";
import { currentMonthYear } from "@/utils/currentMonthYear";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useAuthContext } from "@/hooks/useAuthContext";
import Link from "next/link";
import { useLocale } from "next-intl";

const MonthlyBudget: React.FC = () => {
  const queryBudget = useBudgetQuery();
  const { isAuth, isLoading: isAuthLoading } = useAuthContext();
  const locale = useLocale();
  const { tb, tm, tbg } = useAppTranslation();
  const { data, error, isPending } = queryBudget;
  const currentDate = currentMonthYear();
  const monthlyBudget =
    data?.find(
      (item) =>
        item.name ===
        `monthly budget:${currentDate.mounth}_${currentDate.year}`
    ) ?? null;

  if (isAuthLoading) {
    return <p className="mb-8 text-center">{tm("loading")}</p>;
  }

  if (!isAuth) {
    return (
      <Container>
        <p className="mb-8 text-center">
          {tbg("signInRequired")}{" "}
          <Link className="text-teal-700 underline" href={`/${locale}/signin`}>
            {tb("signIn")}
          </Link>
        </p>
      </Container>
    );
  }

  if (isPending) {
    return (
      <p className="mb-8 text-center">
        {tm("loading")}
        {tm("getBudget")}
      </p>
    );
  }

  return (
    <Container>
      <div className="border-b-gray-200 border-b-1 mb-6 mt-6">
        <BudgetInfo data={monthlyBudget} error={error} />
      </div>
    </Container>
  );
};

export default MonthlyBudget;
