"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatCurrency } from "@/lib/format";
import { getMonthName } from "@/utils/date";
import { Switch } from "@/components/UI/switch";

interface HeaderProps {
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  month: string;
  showEmpty: boolean;
  onToggleEmpty: (value: boolean) => void;
}

export function DashboardHeader({
  monthlyIncome,
  fixedExpenses,
  savingsGoal,
  travelGoal,
  month,
  showEmpty,
  onToggleEmpty,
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
      <label className="flex items-center gap-3 self-start rounded-full border border-border bg-white/70 px-4 py-2.5 text-sm text-foreground shadow-sm">
        <span className="whitespace-nowrap text-muted-foreground">
          {showEmpty ? t("showData") : t("showEmpty")}
        </span>
        <Switch checked={showEmpty} onCheckedChange={onToggleEmpty} />
      </label>
    </header>
  );
}
