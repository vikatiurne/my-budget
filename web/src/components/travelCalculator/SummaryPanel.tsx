"use client";

import { useTranslations } from "next-intl";
import { CATEGORIES } from "./categories";
import { formatMoney, type Currency } from "./currency";
import type { ActiveCategory } from "./types";

interface SummaryPanelProps {
  tripTitle: string;
  travelers: number;
  days: number;
  total: number;
  sharedTotal: number;
  individualTotal: number;
  perPerson: number;
  perDay: number;
  perPersonPerDay: number;
  displayCurrency: Currency;
  activeCategories: ActiveCategory[];
  activeCount: number;
}

export function SummaryPanel({
  tripTitle,
  travelers,
  days,
  total,
  sharedTotal,
  individualTotal,
  perPerson,
  perDay,
  perPersonPerDay,
  displayCurrency,
  activeCategories,
  activeCount,
}: SummaryPanelProps) {
  const t = useTranslations("TravelCalculator");

  return (
    <>
      <section className="mt-10 rounded-3xl bg-primary p-8 text-primary-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-white/70">
          <span>{t("totalEstimate")}</span>
          <span>
            {t("peopleShort", { count: travelers })} •{" "}
            {t("daysShort", { count: days })}
          </span>
        </div>
        <h2 className="mt-3 text-2xl font-bold">
          {tripTitle.trim() || t("untitledTrip")}
        </h2>
        <p className="mt-4 text-sm text-white/70">{t("totalBudgetLabel")}</p>
        <p className="text-4xl font-bold sm:text-5xl">
          {formatMoney(total, displayCurrency)}
        </p>

        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/70">
          <span>
            {t("sharedTotal")}: {formatMoney(sharedTotal, displayCurrency)}
          </span>
          <span>
            {t("individualTotal")}:{" "}
            {formatMoney(individualTotal, displayCurrency)}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-3 items-end divide-x divide-white/20">
          <div className="pr-4">
            <p className="min-h-8 text-[11px] leading-4 text-white/70 sm:min-h-0 sm:text-xs">
              {t("perPerson")}
            </p>
            <p className="mt-1 whitespace-nowrap text-base font-bold sm:text-lg">
              {formatMoney(perPerson, displayCurrency)}
            </p>
          </div>
          <div className="px-4">
            <p className="min-h-8 text-[11px] leading-4 text-white/70 sm:min-h-0 sm:text-xs">
              {t("perDay")}
            </p>
            <p className="mt-1 whitespace-nowrap text-base font-bold sm:text-lg">
              {formatMoney(perDay, displayCurrency)}
            </p>
          </div>
          <div className="pl-4">
            <p className="min-h-8 text-[11px] leading-4 text-white/70 sm:min-h-0 sm:text-xs">
              {t("perPersonPerDay")}
            </p>
            <p className="mt-1 whitespace-nowrap text-base font-bold sm:text-lg">
              {formatMoney(perPersonPerDay, displayCurrency)}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-foreground">
            {t("shareTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t("activeCount", {
              active: activeCount,
              total: CATEGORIES.length,
            })}
          </p>
        </div>

        {activeCount === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {t("shareEmpty")}
          </p>
        ) : (
          <>
            <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-muted">
              {activeCategories.map((category) => (
                <div
                  key={category.key}
                  style={{
                    width: `${category.share}%`,
                    backgroundColor: category.color,
                  }}
                />
              ))}
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3">
              {activeCategories.map((category) => {
                const Icon = category.icon;
                return (
                  <div key={category.key}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: category.color }}
                        />
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{ color: category.color }}
                        />
                        <span className="truncate font-medium text-foreground">
                          {t(`categories.${category.key}`)}
                        </span>
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {formatMoney(category.amount, displayCurrency)} ·{" "}
                        {Math.round(category.share)}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${category.share}%`,
                          backgroundColor: category.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </>
  );
}
