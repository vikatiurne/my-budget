'use client';

import { useTranslations } from "next-intl";
import { Search } from "lucide-react";
import { CardTitle } from "@/components/UI/card";
import { Input } from "@/components/UI/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { CategorySelect, type CategoryOption } from "./CategorySelect";
import type { OperationTab } from "./types";

interface OperationsHeaderProps {
  monthLabel: string;
  filteredCount: number;
  tab: OperationTab;
  onTabChange: (tab: OperationTab) => void;
  query: string;
  onQueryChange: (query: string) => void;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
  categoryOptions: CategoryOption[];
}

export function OperationsHeader({
  monthLabel,
  filteredCount,
  tab,
  onTabChange,
  query,
  onQueryChange,
  selectedCategory,
  onCategoryChange,
  categoryOptions,
}: OperationsHeaderProps) {
  const t = useTranslations("Dashboard.operations");

  const categorySelect = (
    <CategorySelect
      value={selectedCategory ?? "all"}
      onChange={(value) => onCategoryChange(value === "all" ? null : value)}
      options={categoryOptions}
      placeholder={t("allCategories")}
      ariaLabel={t("filterAria")}
    />
  );

  return (
    <>
      <div className="hidden flex-col gap-4 lg:flex lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <CardTitle className="text-2xl font-bold">{t("title", { month: monthLabel })}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t("records", { count: filteredCount })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={tab} onValueChange={(value) => onTabChange(value as OperationTab)}>
            <TabsList className="rounded-full bg-muted/60 p-1">
              <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
              <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
              <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
          </div>
          <div className="w-[220px]">
            {categorySelect}
          </div>
        </div>
      </div>

      <div className="hidden flex-col gap-4 md:flex lg:hidden">
        <div>
          <CardTitle className="text-2xl font-bold">{t("title", { month: monthLabel })}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t("records", { count: filteredCount })}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={tab} onValueChange={(value) => onTabChange(value as OperationTab)}>
            <TabsList className="rounded-full bg-muted/60 p-1">
              <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
              <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
              <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
          </div>
          <div className="w-[220px]">
            {categorySelect}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:hidden">
        <div>
          <CardTitle className="text-2xl font-bold">{t("title", { month: monthLabel })}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{t("records", { count: filteredCount })}</p>
        </div>
        <div className="-mx-1 overflow-x-auto px-1">
          <Tabs value={tab} onValueChange={(value) => onTabChange(value as OperationTab)}>
            <TabsList className="inline-flex w-max rounded-full bg-muted/60 p-1">
              <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
              <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
              <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
          </div>
          <div className="min-w-0 flex-1">
            {categorySelect}
          </div>
        </div>
      </div>
    </>
  );
}
