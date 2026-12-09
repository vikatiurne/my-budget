"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { getMonthName } from "@/utils/date";
import { getCategoryIcon } from "@/lib/categories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/UI/card";
import { Badge } from "@/components/UI/badge";
import { Input } from "@/components/UI/input";
import { Button } from "@/components/UI/button";
import { Select } from "@/components/UI/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { useDeleteIncome } from "@/lib/hooks/useIncomes";
import { useDeleteTransaction } from "@/lib/hooks/useBudgetData";
import { useCategoryLabel } from "@/lib/useCategoryLabel";

type OperationTab = "all" | "expense" | "income";

interface OperationsListProps {
  operations: Transaction[];
  budgetId: string;
  month: string;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
}

export function OperationsList({
  operations,
  budgetId,
  month,
  selectedCategory,
  onCategoryChange,
}: OperationsListProps) {
  const t = useTranslations("Dashboard.operations");
  const locale = useLocale();
  const categoryLabel = useCategoryLabel();
  const [tab, setTab] = useState<OperationTab>("all");
  const [query, setQuery] = useState("");
  const deleteExpense = useDeleteTransaction(budgetId);
  const deleteIncome = useDeleteIncome();

  useEffect(() => {
    onCategoryChange(null);
  }, [tab, onCategoryChange]);

  const pendingId = deleteExpense.isPending
    ? deleteExpense.variables
    : deleteIncome.isPending
      ? deleteIncome.variables
      : null;

  const monthLabel = useMemo(() => {
    const [year, monthNumber] = month.split("-");
    return `${getMonthName(Number(monthNumber) - 1, locale)} ${year}`;
  }, [locale, month]);

  const categories = useMemo(() => {
    const seen = new Set<string>();
    return operations
      .filter((operation) => {
        if (seen.has(operation.category)) return false;
        seen.add(operation.category);
        return true;
      })
      .map((operation) => ({
        value: operation.category,
        label: categoryLabel(operation.categoryId, operation.category),
      }));
  }, [categoryLabel, operations]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return operations.filter((operation) => {
      const matchesTab = tab === "all" || operation.type === tab;
      const matchesCategory =
        !selectedCategory || operation.category === selectedCategory;
      const matchesQuery =
        !q ||
        operation.title.toLowerCase().includes(q) ||
        operation.category.toLowerCase().includes(q);
      return matchesTab && matchesCategory && matchesQuery;
    });
  }, [operations, query, selectedCategory, tab]);

  const emptyText =
    tab === "expense"
      ? t("emptyExpense")
      : tab === "income"
        ? t("emptyIncome")
        : t("emptyAll");

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <CardTitle className="text-2xl font-bold">
              {t("title", { month: monthLabel })}
            </CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("records", { count: filtered.length })}
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-[520px]">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t("searchPlaceholder")}
                className="pl-9"
              />
            </div>
            <div className="sm:w-[220px]">
              <Select
                value={selectedCategory ?? "all"}
                onChange={(event) =>
                  onCategoryChange(
                    event.target.value === "all" ? null : event.target.value
                  )
                }
                aria-label={t("filterAria")}
              >
                <option value="all">{t("allCategories")}</option>
                {categories.map((category) => (
                  <option key={category.value} value={category.value}>
                    {category.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        <Tabs
          value={tab}
          onValueChange={(value) => setTab(value as OperationTab)}
        >
          <TabsList className="rounded-full bg-muted/60 p-1">
            <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
            <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
            <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>

      <CardContent className="p-0">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            {emptyText}
          </div>
        ) : (
          <ul className="px-6">
            {filtered.map((operation, index) => {
              const isIncome = operation.type === "income";
              const isDeleting = pendingId === operation.id;
              const Icon = getCategoryIcon(operation.categoryIcon);
              return (
                <li
                  key={`${operation.type}-${operation.id}`}
                  className={`flex items-center gap-4 py-4 ${
                    index !== filtered.length - 1 ? "border-b border-border" : ""
                  } ${isDeleting ? "opacity-50" : ""}`}
                >
                  <div
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
                      isIncome
                        ? "bg-[#E6F1EA] text-primary"
                        : "bg-[#F5F0E8] text-[#5C5147]"
                    }`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">
                      {operation.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <Badge
                        variant={
                          operation.savingsFlow
                            ? "warning"
                            : isIncome
                              ? "success"
                              : "muted"
                        }
                        className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                      >
                        {categoryLabel(operation.categoryId, operation.category)}
                      </Badge>
                      <span>
                        {formatDate(operation.date, locale, {
                          today: t("today"),
                          yesterday: t("yesterday"),
                        })}
                      </span>
                      {operation.note && operation.title !== operation.note ? (
                        <span className="truncate">{operation.note}</span>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p
                      className={`whitespace-nowrap text-lg font-bold ${
                        isIncome ? "text-primary" : "text-foreground"
                      }`}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(operation.amount)}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={
                        isIncome ? t("deleteIncome") : t("deleteExpense")
                      }
                      onClick={() =>
                        isIncome
                          ? deleteIncome.mutate(operation.id)
                          : deleteExpense.mutate(operation.id)
                      }
                      disabled={isDeleting || !budgetId}
                      className="text-muted-foreground hover:text-accent"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
