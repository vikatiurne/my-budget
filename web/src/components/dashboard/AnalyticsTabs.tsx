"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import type { BudgetData, CategoryImpact as CategoryImpactItem } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/UI/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { BalanceCascade } from "./BalanceCascade";
import { CategoryImpact } from "./CategoryImpact";

const DailyRhythmChart = dynamic(
  () => import("./DailyRhythmChart").then((mod) => mod.DailyRhythmChart),
  {
    ssr: false,
    loading: () => <div className="h-[340px] animate-pulse rounded-2xl bg-muted" />,
  }
);

interface AnalyticsTabsProps {
  data: BudgetData;
  categories: CategoryImpactItem[];
  selectedCategory: string | null;
  onCategorySelect: (category: string | null) => void;
}

export function AnalyticsTabs({
  data,
  categories,
  selectedCategory,
  onCategorySelect,
}: AnalyticsTabsProps) {
  const [tab, setTab] = useState("rhythm");

  const meta = {
    rhythm: {
      title: "Ритм по днях",
      subtitle: `Пунктирна лінія — безпечний денний ліміт (${formatCurrency(data.dailyLimit)})`,
    },
    cascade: {
      title: "Каскад балансу",
      subtitle: "Покроковий шлях від доходу до безпечного денного ліміту",
    },
    categories: {
      title: "Вплив категорій",
      subtitle:
        "Плитки категорій з часткою та щоденним впливом на ліміт + фільтр операцій нижче",
    },
  } as const;

  const active = meta[tab as keyof typeof meta];

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <CardTitle className="text-2xl font-bold">{active.title}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">{active.subtitle}</p>
          </div>
          <Tabs value={tab} onValueChange={setTab} className="w-full xl:w-auto">
            <TabsList className="grid! w-full grid-cols-2 gap-1! rounded-2xl bg-muted/70 p-1 xl:flex! xl:w-auto xl:rounded-full">
              <TabsTrigger
                value="rhythm"
                className="w-full justify-center px-3! text-xs! xl:px-4! xl:text-sm! data-[state=active]:shadow-none"
              >
                Ритм по днях
              </TabsTrigger>
              <TabsTrigger
                value="cascade"
                className="w-full justify-center px-3! text-xs! xl:px-4! xl:text-sm!"
              >
                Каскад балансу
              </TabsTrigger>
              <TabsTrigger
                value="categories"
                className="col-span-2 w-full justify-center px-3! text-xs! xl:col-span-1 xl:px-4! xl:text-sm!"
              >
                Вплив категорій
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        {tab === "rhythm" && (
          <DailyRhythmChart data={data.chartData} dailyLimit={data.dailyLimit} />
        )}
        {tab === "cascade" && <BalanceCascade data={data} />}
        {tab === "categories" && (
          <CategoryImpact
            categories={categories}
            activeCategory={selectedCategory}
            onCategoryClick={onCategorySelect}
            monthlyIncome={data.monthlyIncome}
            fixedExpenses={data.fixedExpenses}
            travelGoal={data.travelGoal}
          />
        )}
      </CardContent>
    </Card>
  );
}
