"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/UI/badge";
import { cn } from "@/lib/utils";
import type { CategoryKey } from "./categories";
import { CategoryGroup } from "./CategoryGroup";
import { type Currency, type Rates } from "./currency";
import { groupExpensesByCategory } from "./helpers";
import type { Expense } from "./types";

interface ExpenseListProps {
  visibleExpenses: Expense[];
  onlySelected: boolean;
  onOnlySelectedChange: (value: boolean) => void;
  displayCurrency: Currency;
  rates: Rates;
  days: number;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  readOnly?: boolean;
  canEdit?: (expense: Expense) => boolean;
  canDelete?: (expense: Expense) => boolean;
}

export function ExpenseList({
  visibleExpenses,
  onlySelected,
  onOnlySelectedChange,
  displayCurrency,
  rates,
  days,
  onEdit,
  onDelete,
  readOnly = false,
  canEdit,
  canDelete,
}: ExpenseListProps) {
  const t = useTranslations("TravelCalculator");
  const [openCategories, setOpenCategories] = useState<CategoryKey[]>([]);

  const groups = useMemo(
    () =>
      groupExpensesByCategory(
        visibleExpenses,
        days,
        displayCurrency,
        rates
      ),
    [visibleExpenses, days, displayCurrency, rates]
  );

  const toggleCategory = (category: CategoryKey) => {
    setOpenCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  return (
    <section className="mt-10">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2 text-xl font-bold text-foreground">
          {t("expensesTitle")}
          <Badge variant="muted">{visibleExpenses.length}</Badge>
        </h2>
        <div className="grid w-full grid-cols-2 rounded-full bg-muted p-1 sm:flex sm:w-auto sm:self-start">
          <button
            type="button"
            onClick={() => onOnlySelectedChange(false)}
            className={cn(
              "w-full rounded-full px-4 py-1.5 text-sm font-semibold transition sm:w-auto",
              !onlySelected
                ? "bg-white text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            {t("allCategories")}
          </button>
          <button
            type="button"
            onClick={() => onOnlySelectedChange(true)}
            className={cn(
              "w-full rounded-full px-4 py-1.5 text-sm font-semibold transition sm:w-auto",
              onlySelected
                ? "bg-white text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            {t("onlySelected")}
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {visibleExpenses.length === 0 ? (
          <div className="rounded-2xl border border-border bg-white">
            <p className="px-5 py-8 text-center text-sm text-muted-foreground">
              {t("emptyList")}
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <CategoryGroup
              key={group.category.key}
              category={group.category}
              expenses={group.expenses}
              total={group.total}
              displayCurrency={displayCurrency}
              rates={rates}
              days={days}
              open={openCategories.includes(group.category.key)}
              onToggle={() => toggleCategory(group.category.key)}
              onEdit={onEdit}
              onDelete={onDelete}
              readOnly={readOnly}
              canEdit={canEdit}
              canDelete={canDelete}
            />
          ))
        )}
      </div>
    </section>
  );
}
