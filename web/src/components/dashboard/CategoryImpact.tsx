"use client";

import type { CategoryImpact as CategoryImpactItem } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { Badge } from "@/components/UI/badge";
import { Separator } from "@/components/UI/separator";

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
  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Натисніть на категорію, щоб відфільтрувати список витрат нижче
        </p>
        {activeCategory ? (
          <button
            type="button"
            onClick={() => onCategoryClick(null)}
            className="w-full self-start rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/15 sm:w-auto sm:py-1"
          >
            {activeCategory} · скинути
          </button>
        ) : (
          <span className="text-sm text-muted-foreground">Усі категорії</span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((item) => {
          const active = activeCategory === item.category;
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
                <p className="font-semibold text-foreground">
                  <span className="mr-2">{item.categoryIcon}</span>
                  {item.category}
                </p>
                <span className="text-sm text-muted-foreground">{item.percent}%</span>
              </div>
              <p className="mt-4 text-2xl font-bold tracking-tight text-foreground">
                {formatCurrency(item.amount)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                ~{formatCurrency(item.perDay)}/день на ліміт
              </p>
            </button>
          );
        })}
      </div>

      <Separator className="my-5" />
      <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">
          Дохід: <span className="text-foreground">{formatCurrency(monthlyIncome)}</span> ·
          Обов&apos;язкові: <span className="text-foreground">{formatCurrency(fixedExpenses)}</span> ·
          Накопичення: <span className="text-foreground">{formatCurrency(savingsGoal)}</span> ·
          Ціль подорожі: <span className="text-foreground">{formatCurrency(travelGoal)}</span>
        </p>
        <Badge variant="success" className="self-start px-3 py-1.5">
          <span className="h-2 w-2 rounded-full bg-[#4CAF7A]" />
          Живий перерахунок
        </Badge>
      </div>
    </div>
  );
}
