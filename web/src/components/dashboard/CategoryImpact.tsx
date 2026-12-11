"use client";

import { useTranslations } from "next-intl";
import type { CategoryImpact as CategoryImpactItem } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { Badge } from "@/components/UI/badge";
import { Separator } from "@/components/UI/separator";
import { getCategoryIcon } from "@/lib/categories";
import { useCategoryLabel } from "@/lib/useCategoryLabel";

interface CategoryImpactProps {
  categories: CategoryImpactItem[];
  activeCategory: string | null;
  onCategoryClick: (category: string | null) => void;
  monthlyIncome: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
}

export function CategoryImpact({
  categories,
  activeCategory,
  onCategoryClick,
  monthlyIncome,
  fixedExpenses,
  savingsGoal,
  travelGoal,
}: CategoryImpactProps) {
  const t = useTranslations("Dashboard.categoryImpact");
  const categoryLabel = useCategoryLabel();
  const activeItem = activeCategory
    ? categories.find((item) => item.category === activeCategory)
    : undefined;
  const activeLabel = activeItem
    ? categoryLabel(activeItem.categoryId, activeItem.category)
    : activeCategory;

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {t("hint")}
        </p>
        {activeCategory ? (
          <button
            type="button"
            onClick={() => onCategoryClick(null)}
            className="w-full self-start rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/15 sm:w-auto sm:py-1"
          >
            {activeLabel} · {t("reset")}
          </button>
        ) : (
          <span className="text-sm text-muted-foreground">{t("all")}</span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((item) => {
          const active = activeCategory === item.category;
          const Icon = getCategoryIcon(item.categoryIcon);
          return (
            <button
              key={item.category}
              type="button"
              onClick={() => onCategoryClick(active ? null : item.category)}
              className={`rounded-2xl border bg-white p-5 text-left shadow-[0_2px_10px_rgba(31,77,63,0.03)] transition hover:border-primary/50 hover:shadow-[0_6px_18px_rgba(31,77,63,0.06)] ${
                active ? "border-primary ring-2 ring-primary/20" : "border-border"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="flex items-center font-semibold text-foreground">
                  <Icon className="mr-2 h-4 w-4 shrink-0" />
                  {categoryLabel(item.categoryId, item.category)}
                </p>
                <span className="text-sm text-muted-foreground">{item.percent}%</span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-foreground">
                {formatCurrency(item.amount)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("perDay", { amount: formatCurrency(item.perDay) })}
              </p>
            </button>
          );
        })}
      </div>

      <Separator className="my-5" />
      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">
          {t("summary", {
            income: formatCurrency(monthlyIncome),
            fixed: formatCurrency(fixedExpenses),
            savings: formatCurrency(savingsGoal),
            travel: formatCurrency(travelGoal),
          })}
        </p>
        <Badge variant="success" className="self-start px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4CAF7A]" />
          {t("live")}
        </Badge>
      </div>
    </div>
  );
}
