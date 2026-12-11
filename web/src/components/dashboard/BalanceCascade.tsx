"use client";

import { useTranslations } from "next-intl";
import { formatCurrency } from "@/lib/format";
import type { BudgetData } from "@/lib/types";
import { Progress } from "@/components/UI/progress";
import { Separator } from "@/components/UI/separator";

interface BalanceCascadeProps {
  data: BudgetData;
}

export function BalanceCascade({ data }: BalanceCascadeProps) {
  const t = useTranslations("Dashboard.balance");
  const max = data.monthlyIncome || 1;

  const rows = [
    {
      label: t("monthlyIncome"),
      amount: data.monthlyIncome,
      value: 100,
      color: "bg-primary",
      amountClass: "text-foreground",
      prefix: "",
    },
    {
      label: t("fixedExpenses"),
      amount: data.fixedExpenses,
      value: (data.fixedExpenses / max) * 100,
      color: "bg-[#C9C2B6]",
      amountClass: "text-muted-foreground",
      prefix: "-",
    },
    {
      label: t("savings"),
      amount: data.savingsGoal,
      value: (data.savingsGoal / max) * 100,
      color: "bg-[#6F927F]",
      amountClass: "text-muted-foreground",
      prefix: "-",
    },
    {
      label: t("travelGoal"),
      amount: data.travelGoal,
      value: (data.travelGoal / max) * 100,
      color: "bg-[#F5C542]",
      amountClass: "text-muted-foreground",
      prefix: "-",
    },
    {
      label: t("currentExpenses"),
      amount: data.currentExpenses,
      value: Math.max((data.currentExpenses / max) * 100, 2),
      color: "bg-accent",
      amountClass: "text-accent",
      prefix: "-",
    },
    {
      label: t("freePool"),
      amount: data.freePool,
      value: (data.freePool / max) * 100,
      color: "bg-primary",
      amountClass: "text-primary",
      prefix: "",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="space-y-5">
        {rows.map((row) => (
          <div key={row.label}>
            <div className="mb-2 flex items-baseline justify-between gap-4">
              <p className="text-sm font-medium text-foreground">{row.label}</p>
              <p className={`text-sm font-semibold ${row.amountClass}`}>
                {row.prefix}
                {formatCurrency(row.amount)}
              </p>
            </div>
            <Progress value={row.value} className="h-2.5 bg-[#EBE6DD]" indicatorClassName={row.color} />
          </div>
        ))}
      </div>

      <Separator className="my-2" />

      <div className="flex flex-col gap-2 pt-1 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">
          {t("formula")}{" "}
          <span className="text-foreground/80">
            {t("formulaValue", { count: data.daysLeft })}
          </span>
        </p>
        <p className="font-semibold text-foreground">
          {t("dailyLimit", {
            freePool: formatCurrency(data.freePool),
            days: data.daysLeft,
            dailyLimit: formatCurrency(data.dailyLimit),
          })}
        </p>
      </div>
    </div>
  );
}
