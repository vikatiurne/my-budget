"use client";

import { useTranslations } from "next-intl";
import { ReceiptText } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/format";

interface LinkedTransactionItem {
  _id: string;
  title: string;
  price: number;
  createdAt?: string;
}

interface LinkedTransactionsListProps {
  expenses: LinkedTransactionItem[];
  isLoading?: boolean;
}

export function LinkedTransactionsList({
  expenses,
  isLoading = false,
}: LinkedTransactionsListProps) {
  const t = useTranslations("TravelDetail");
  const total = expenses.reduce((sum, expense) => sum + expense.price, 0);

  return (
    <section className="mx-auto mt-6 max-w-4xl rounded-3xl border border-border bg-white p-5 shadow-[0_4px_20px_rgba(31,77,63,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-foreground">
            <ReceiptText className="h-5 w-5 text-primary" />
            {t("linkedTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("linkedHint")}</p>
        </div>
        {expenses.length > 0 && (
          <div className="shrink-0 text-right">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {t("linkedTotal")}
            </p>
            <p className="text-lg font-bold text-foreground">
              {formatCurrency(total)}
            </p>
          </div>
        )}
      </div>

      {isLoading ? (
        <p className="mt-4 text-sm text-muted-foreground">
          {t("linkedLoading")}
        </p>
      ) : expenses.length === 0 ? (
        <p className="mt-4 rounded-xl bg-muted/50 px-4 py-6 text-center text-sm text-muted-foreground">
          {t("linkedEmpty")}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {expenses.map((expense) => (
            <li
              key={expense._id}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {expense.title}
                </p>
                {expense.createdAt && (
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(expense.createdAt)}
                  </p>
                )}
              </div>
              <p className="shrink-0 text-sm font-bold text-foreground">
                {formatCurrency(expense.price)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
