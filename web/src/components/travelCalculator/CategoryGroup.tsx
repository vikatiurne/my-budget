"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronUp, Pencil, User, X } from "lucide-react";
import { Badge } from "@/components/UI/badge";
import { cn } from "@/lib/utils";
import type { CategoryDef } from "./categories";
import { convert, formatMoney, type Currency, type Rates } from "./currency";
import { getExpenseDaysCount, getExpenseTotal } from "./helpers";
import type { Expense } from "./types";

interface CategoryGroupProps {
  category: CategoryDef;
  expenses: Expense[];
  total: number;
  displayCurrency: Currency;
  rates: Rates;
  days: number;
  open: boolean;
  onToggle: () => void;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
  readOnly?: boolean;
  canEdit?: (expense: Expense) => boolean;
  canDelete?: (expense: Expense) => boolean;
}

export function CategoryGroup({
  category,
  expenses,
  total,
  displayCurrency,
  rates,
  days,
  open,
  onToggle,
  onEdit,
  onDelete,
  readOnly = false,
  canEdit,
  canDelete,
}: CategoryGroupProps) {
  const t = useTranslations("TravelCalculator");
  const contentId = useId();
  const Icon = category.icon;

  return (
    <div className="rounded-2xl border border-border bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={contentId}
        className={cn(
          "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left transition hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/20",
          open && "rounded-b-none"
        )}
      >
        <span
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted"
          style={{ color: category.color }}
        >
          <Icon className="h-4 w-4" />
        </span>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <p className="truncate font-semibold text-foreground">
            {t(`categories.${category.key}`)}
          </p>
          <Badge variant="muted">{expenses.length}</Badge>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <p className="font-bold text-foreground">
            {formatMoney(total, displayCurrency)}
          </p>
          {open ? (
            <ChevronUp className="h-4 w-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          )}
        </div>
      </button>

      {open && (
        <div id={contentId} className="border-t border-border">
          {expenses.map((expense) => {
            const computedTotal = getExpenseTotal(expense, days);
            const secondary =
              expense.currency !== displayCurrency
                ? convert(
                    computedTotal,
                    expense.currency,
                    displayCurrency,
                    rates
                  )
                : null;
            const quantity = expense.quantity ?? 1;
            const isDaily = Boolean(expense.isDaily);
            const daysCount = getExpenseDaysCount(expense, days);
            const hasDays = isDaily || daysCount > 1;
            const editable = !readOnly && (canEdit ? canEdit(expense) : true);
            const deletable =
              !readOnly && (canDelete ? canDelete(expense) : true);
            const breakdown = hasDays
              ? quantity > 1
                ? t("breakdownQtyDaily", {
                    count: quantity,
                    days: daysCount,
                    amount: formatMoney(expense.amount, expense.currency),
                  })
                : t("breakdownDaily", {
                    days: daysCount,
                    amount: formatMoney(expense.amount, expense.currency),
                  })
              : quantity > 1
                ? t("breakdownQty", {
                    count: quantity,
                    amount: formatMoney(expense.amount, expense.currency),
                  })
                : null;

            return (
              <div
                key={expense.id}
                className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate font-semibold text-foreground">
                      {expense.title}
                    </p>
                    {expense.splitType === "individual" && (
                      <Badge variant="warning" className="px-1.5!">
                        <User className="h-3 w-3" />
                      </Badge>
                    )}
                    {expense.createdBy === "guest" && (
                      <Badge
                        variant="warning"
                        className="shrink-0 truncate px-1.5!"
                      >
                        {t("addedBy", {
                          name: expense.guestName || t("guestName"),
                        })}
                      </Badge>
                    )}
                  </div>
                  {breakdown !== null && (
                    <p className="text-xs text-muted-foreground">
                      {breakdown}
                    </p>
                  )}
                </div>

                <div className="shrink-0 text-right">
                  <p className="font-bold text-foreground">
                    {formatMoney(computedTotal, expense.currency)}
                  </p>
                  {secondary !== null && (
                    <p className="text-xs text-muted-foreground">
                      ({formatMoney(secondary, displayCurrency)})
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {editable && (
                    <button
                      type="button"
                      aria-label={t("edit")}
                      onClick={() => onEdit(expense)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                  )}
                  {deletable && (
                    <button
                      type="button"
                      aria-label={t("delete")}
                      onClick={() => onDelete(expense.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-red-50 hover:text-red-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
