"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { formatCurrency } from "@/lib/format";
import { getMonthName } from "@/utils/date";


interface HeaderProps {
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  month: string;
}

export function DashboardHeader({
  monthlyIncome,
  fixedExpenses,
  savingsGoal,
  travelGoal,
  month,
}: HeaderProps) {
  const t = useTranslations("Dashboard.header");
  const locale = useLocale();
  const [year, monthNumber] = month.split("-");
  const monthLabel = getMonthName(Number(monthNumber) - 1, locale);

  return (
    <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("title", { month: monthLabel, year })}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          {t("summary", {
            income: formatCurrency(monthlyIncome),
            fixed: formatCurrency(fixedExpenses),
            savings: formatCurrency(savingsGoal),
            travel: formatCurrency(travelGoal),
          })}
        </p>
      </div>
      <Link
        href="/budgets"
        className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-full border border-primary/25 bg-white px-5 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
      >
        {t("allBudgets")}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </header>
  );
}
