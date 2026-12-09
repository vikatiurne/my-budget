"use client";

import { useState } from "react";
import { useBudgetData } from "@/lib/hooks/useBudgetData";
import { HomeEmptyState } from "@/components/home/HomeEmptyState";
import { DashboardHeader } from "./Header";
import { DailyLimitCard } from "./DailyLimitCard";
import { AnalyticsTabs } from "./AnalyticsTabs";
import { OperationsList } from "./OperationsList";
import { EmptyState } from "./EmptyState";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { ErrorState } from "./ErrorState";

export function BudgetDashboard() {
  const [showEmpty, setShowEmpty] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const {
    budget,
    budgetId,
    hasBudget,
    transactions,
    operations,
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
    return <HomeEmptyState />;
  }

  const data = { ...budget, transactions, operations, chartData };

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      <DashboardHeader
        monthlyIncome={data.monthlyIncome}
        fixedExpenses={data.fixedExpenses}
        savingsGoal={data.savingsGoal}
        travelGoal={data.travelGoal}
        month={data.month}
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
              month={data.month}
              totalIncome={data.totalIncome}
              incomeRecordsTotal={data.incomeRecordsTotal}
              fixedExpenses={data.fixedExpenses}
              savingsGoal={data.savingsGoal}
              travelGoal={data.travelGoal}
              currentExpenses={data.currentExpenses}
              savingsWithdrawnTotal={data.savingsWithdrawnTotal}
            />

            <AnalyticsTabs
              data={data}
              categories={categoryImpact}
              selectedCategory={selectedCategory}
              onCategorySelect={setSelectedCategory}
            />

            <OperationsList
              operations={operations}
              budgetId={budgetId}
              month={data.month}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
            />
          </div>
        )}
      </div>
    </main>
  );
}
