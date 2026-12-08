"use client";

import { useTranslations } from "next-intl";
import { Pencil, User, X } from "lucide-react";
import { Badge } from "@/components/UI/badge";
import { cn } from "@/lib/utils";
import { CATEGORY_MAP } from "./categories";
import { convert, formatMoney, type Currency, type Rates } from "./currency";
import type { Expense } from "./types";

interface ExpenseListProps {
  visibleExpenses: Expense[];
  onlySelected: boolean;
  onOnlySelectedChange: (value: boolean) => void;
  displayCurrency: Currency;
  rates: Rates;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export function ExpenseList({
  visibleExpenses,
  onlySelected,
  onOnlySelectedChange,
  displayCurrency,
  rates,
  onEdit,
  onDelete,
}: ExpenseListProps) {
  const t = useTranslations("TravelCalculator");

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

      <div className="mt-4 rounded-2xl border border-border bg-white">
        {visibleExpenses.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">
            {t("emptyList")}
          </p>
        ) : (
          visibleExpenses.map((expense) => {
            const category = CATEGORY_MAP[expense.category];
            const Icon = category.icon;
            const secondary =
              expense.currency !== displayCurrency
                ? convert(
                    expense.amount,
                    expense.currency,
                    displayCurrency,
                    rates
                  )
                : null;
            return (
              <>
               {expense.splitType === "individual" && (
                      <Badge variant="warning" className="shrink-0 m-1">
                        <User className="h-3 w-3" />
                        {t("individualBadge")}
                      </Badge>
                    )}
              <div
                key={expense.id}
                className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"
                  style={{ color: category.color }}
                >
                  <Icon className="h-4 w-4" />
                </span>
                
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate font-semibold text-foreground">
                      {expense.title}
                    </p>
                   
                  </div>
                  <Badge variant="muted" className="mt-1">
                    {t(`categories.${expense.category}`)}
                  </Badge>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-bold text-foreground">
                    {formatMoney(expense.amount, expense.currency)}
                  </p>
                  {secondary !== null && (
                    <p className="text-xs text-muted-foreground">
                      ({formatMoney(secondary, displayCurrency)})
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={t("edit")}
                    onClick={() => onEdit(expense)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("delete")}
                    onClick={() => onDelete(expense.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
              </>
            );
          })
        )}
      </div>
    </section>
  );
}
