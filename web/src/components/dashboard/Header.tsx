"use client";

import { formatCurrency } from "@/lib/format";
import { Switch } from "@/components/UI/switch";

interface HeaderProps {
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  showEmpty: boolean;
  onToggleEmpty: (value: boolean) => void;
}

export function DashboardHeader({
  monthlyIncome,
  fixedExpenses,
  savingsGoal,
  travelGoal,
  showEmpty,
  onToggleEmpty,
}: HeaderProps) {
  return (
    <header className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          Бюджет на грудень 2026
        </h1>
        <p className="mt-2 text-sm text-muted-foreground sm:text-base">
          Дохід {formatCurrency(monthlyIncome)} • Обов&apos;язкові{" "}
          {formatCurrency(fixedExpenses)} • Накопичення{" "}
          {formatCurrency(savingsGoal)} • Ціль подорожі {formatCurrency(travelGoal)}
        </p>
      </div>
      <label className="flex items-center gap-3 self-start rounded-full border border-border bg-white/70 px-4 py-2.5 text-sm text-foreground shadow-sm">
        <span className="whitespace-nowrap text-muted-foreground">
          {showEmpty ? "Показати дані" : "Показати порожній стан"}
        </span>
        <Switch checked={showEmpty} onCheckedChange={onToggleEmpty} />
      </label>
    </header>
  );
}
