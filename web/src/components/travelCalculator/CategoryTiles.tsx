"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { CATEGORIES, type CategoryKey } from "./categories";
import {
  convert,
  formatMoney,
  type Currency,
  type Rates,
} from "./currency";

interface CategoryTilesProps {
  selectedCategory: CategoryKey;
  onSelectCategory: (key: CategoryKey) => void;
  categoryCounts: Record<CategoryKey, number>;
  categoryTotalsUAH: Record<CategoryKey, number>;
  displayCurrency: Currency;
  rates: Rates;
  onlySelected: boolean;
  onOnlySelectedChange: (value: boolean) => void;
}

export function CategoryTiles({
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  categoryTotalsUAH,
  displayCurrency,
  rates,
  onlySelected,
  onOnlySelectedChange,
}: CategoryTilesProps) {
  const t = useTranslations("TravelCalculator");

  return (
    <>
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {t("categoriesTitle")}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("categoriesSubtitle")}
          </p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={onlySelected}
            onChange={(event) => onOnlySelectedChange(event.target.checked)}
            className="h-4 w-4 rounded border-border accent-[var(--primary)]"
          />
          {t("filterBySelected")}
        </label>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {CATEGORIES.map(({ key, icon: Icon, color }) => {
          const active = selectedCategory === key;
          const count = categoryCounts[key];
          const amount = convert(
            categoryTotalsUAH[key],
            "UAH",
            displayCurrency,
            rates
          );
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectCategory(key)}
              className={cn(
                "rounded-2xl border p-3 text-left transition",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-white hover:border-primary"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                      active ? "bg-white/15 text-white" : "bg-muted"
                    )}
                    style={active ? undefined : { color }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <p className="truncate text-sm font-semibold">
                    {t(`categories.${key}`)}
                  </p>
                </div>
                {count > 0 && (
                  <span
                    className={cn(
                      "flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-bold",
                      active
                        ? "bg-white/15 text-white"
                        : "bg-muted/70 text-muted-foreground"
                    )}
                  >
                    {count}
                  </span>
                )}
              </div>
              <p
                className={cn(
                  "mt-2 text-base font-bold text-center",
                  active ? "text-white" : "text-foreground"
                )}
              >
                {formatMoney(amount, displayCurrency)}
              </p>
            </button>
          );
        })}
      </div>
    </>
  );
}
