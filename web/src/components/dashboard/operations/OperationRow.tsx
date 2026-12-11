'use client';

import { useLocale, useTranslations } from "next-intl";
import { Settings, X } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { getCategoryIcon } from "@/lib/categories";

interface OperationRowProps {
  operation: Transaction;
  isLast: boolean;
  isDeleting: boolean;
  budgetId: string;
  onSettings: () => void;
  onDelete: () => void;
}

export function OperationRow({
  operation,
  isLast,
  isDeleting,
  budgetId,
  onSettings,
  onDelete,
}: OperationRowProps) {
  const t = useTranslations("Dashboard.operations");
  const locale = useLocale();
  const isIncome = operation.type === "income";
  const Icon = getCategoryIcon(operation.categoryIcon);
  const categoryIcon = (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
      <Icon className="h-5 w-5" />
    </div>
  );

  const amount = (
    <p
      className={`shrink-0 whitespace-nowrap text-sm font-bold sm:text-base ${
        isIncome ? "text-primary" : "text-foreground"
      }`}
    >
      {isIncome ? "+" : "-"}
      {formatCurrency(operation.amount)}
    </p>
  );

  const settingsButton = (
    <button
      type="button"
      aria-label={t("settings")}
      onClick={onSettings}
      disabled={!budgetId}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
    >
      <Settings className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
    </button>
  );

  const deleteButton = (
    <button
      type="button"
      aria-label={isIncome ? t("deleteIncome") : t("deleteExpense")}
      onClick={onDelete}
      disabled={isDeleting || !budgetId}
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-destructive disabled:pointer-events-none disabled:opacity-50"
    >
      <X className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} />
    </button>
  );

  const actionButtons = (
    <div className="flex shrink-0 items-center gap-1">
      {!isIncome && settingsButton}
      {deleteButton}
    </div>
  );

  return (
    <li
      className={`py-3 sm:py-4 ${
        !isLast ? "border-b border-border" : ""
      } ${isDeleting ? "opacity-50" : ""}`}
    >
      <div className="flex items-start gap-3 sm:gap-4 md:hidden">
        {categoryIcon}

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="min-w-0 flex-1 truncate font-semibold text-foreground">
              {operation.title}
            </p>
            {actionButtons}
          </div>

          <div className="mt-1 mr-1 flex items-center justify-between gap-3">
            <p className="min-w-0 truncate text-xs text-muted-foreground">
              <span className="whitespace-nowrap">
                {formatDate(operation.date, locale, { today: t("today"), yesterday: t("yesterday") })}
              </span>
            </p>
            {amount}
          </div>
        </div>
      </div>

      <div className="hidden items-center gap-4 md:grid md:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-0 items-center gap-3">
          {categoryIcon}

          <p className="min-w-0 truncate font-semibold text-foreground">
            {operation.title}
          </p>

          <p className="shrink-0 whitespace-nowrap text-xs text-muted-foreground">
            {formatDate(operation.date, locale, { today: t("today"), yesterday: t("yesterday") })}
          </p>
        </div>

        <div className="grid grid-cols-[100px_24px_24px] items-center justify-items-end gap-2 justify-self-end">
          <div className="w-full text-right">
            {amount}
          </div>

          {isIncome ? (
            <span aria-hidden="true" className="h-4 w-4" />
          ) : (
            settingsButton
          )}

          {deleteButton}
        </div>
      </div>
    </li>
  );
}
