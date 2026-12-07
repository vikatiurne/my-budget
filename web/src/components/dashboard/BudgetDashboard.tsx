"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useBudgetData } from "@/lib/hooks/useBudgetData";
import { DashboardHeader } from "./Header";
import { DailyLimitCard } from "./DailyLimitCard";
import { AnalyticsTabs } from "./AnalyticsTabs";
import { ExpensesList } from "./ExpensesList";
import { EmptyState } from "./EmptyState";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { ErrorState } from "./ErrorState";

export function BudgetDashboard() {
  const locale = useLocale();
  const [showEmpty, setShowEmpty] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const {
    budget,
    budgetId,
    hasBudget,
    transactions,
    chartData,
    categoryImpact,
    isLoading,
    isError,
    error,
    refetch,
  } = useBudgetData();

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  }

  if (!hasBudget || !budget || !budgetId) {
    return (
      <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
        <DashboardHeader
          monthlyIncome={0}
          fixedExpenses={0}
          travelGoal={0}
          showEmpty={showEmpty}
          onToggleEmpty={setShowEmpty}
        />
        <div className="mt-8 space-y-6">
          {showEmpty ? <EmptyState /> : (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
              <h2 className="text-xl font-semibold text-foreground">Бюджет на цей місяць ще не створено</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Створіть місячний бюджет, щоб побачити денний ліміт, аналітику та додавати витрати.
              </p>
              <Link
                href={`/${locale}/budget`}
                className="mt-4 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
              >
                Створити бюджет
              </Link>
            </div>
          )}
        </div>
      </main>
    );
  }

  const data = { ...budget, transactions, chartData };

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      <DashboardHeader
        monthlyIncome={data.monthlyIncome}
        fixedExpenses={data.fixedExpenses}
        travelGoal={data.travelGoal}
        showEmpty={showEmpty}
        onToggleEmpty={setShowEmpty}
      />

      <div className="mt-8">
        {showEmpty ? (
          <EmptyState />
        ) : (
          <div className="space-y-6">
            <DailyLimitCard
              dailyLimit={data.dailyLimit}
              freePool={data.freePool}
              daysLeft={data.daysLeft}
              budgetId={budgetId}
            />

            <AnalyticsTabs
              data={data}
              categories={categoryImpact}
              selectedCategory={selectedCategory}
              onCategorySelect={setSelectedCategory}
            />

            <ExpensesList
              transactions={transactions}
              budgetId={budgetId}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />
          </div>
        )}
      </div>
    </main>
  );
}
