"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Compass, Plane, Plus } from "lucide-react";
import { CreateBudgetModal, type BudgetPreset } from "@/components/budget/CreateBudgetModal";
import { HomeBenefits } from "./HomeBenefits";
import { usePreviousBudgetQuery } from "@/hooks/usePreviousBudgetQuery";
import { useTripsQuery } from "@/hooks/useTripsQuery";
import { currentMonthYear } from "@/utils/currentMonthYear";
import {
  getDaysLeftInMonth,
  getMonthName,
  getPreviousMonthYear,
} from "@/utils/date";
import { formatCurrency } from "@/lib/format";

export function HomeEmptyState() {
  const t = useTranslations("HomeEmpty");
  const locale = useLocale();
  const [modalOpen, setModalOpen] = useState(false);
  const [preset, setPreset] = useState<BudgetPreset>("blank");

  const tripsQuery = useTripsQuery();
  const previousBudgetQuery = usePreviousBudgetQuery();
  const savedTrips = tripsQuery.data ?? [];
  const visibleTrips = savedTrips.slice(0, 3);

  const current = currentMonthYear();
  const monthIndex = Number(current.mounth) - 1;
  const monthName = getMonthName(monthIndex, locale);
  const monthGenitive = getMonthName(monthIndex, locale, "genitive");
  const daysLeft = getDaysLeftInMonth();
  const previousMonth = getPreviousMonthYear();
  const previousMonthName = getMonthName(
    Number(previousMonth.mounth) - 1,
    locale,
    "genitive"
  );
  const isPreviousBudgetLoading = previousBudgetQuery.isFetching;
  const hasPreviousBudget = (previousBudgetQuery.data?.length ?? 0) > 0;

  const presets: Array<{
    key: BudgetPreset;
    label: string;
    disabled?: boolean;
  }> = [
    { key: "blank", label: t("presetBlank") },
    {
      key: "november",
      label: t("fillPreviousMonth", { month: previousMonthName }),
      disabled: !hasPreviousBudget || isPreviousBudgetLoading,
    },
  ];

  function openModal(nextPreset: BudgetPreset) {
    setPreset(nextPreset);
    setModalOpen(true);
  }

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      <nav className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
        <Link href={`/${locale}`} className="transition hover:text-foreground">
          {t("breadcrumbHome")}
        </Link>
        <span className="mx-2">•</span>
        <span>
          {t("breadcrumbBudget", { month: monthName, year: current.year })}
        </span>
      </nav>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="max-w-3xl font-serif text-4xl leading-tight tracking-tight text-foreground sm:text-5xl">
          {t("title", { month: monthGenitive })}
        </h1>
        <p className="text-sm text-muted-foreground sm:pb-2">
          {t("daysLeft", { count: daysLeft })}
        </p>
      </div>

      <section className="mt-8 overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground sm:p-10">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/70">
          {t("monthlyBudgetLabel")}
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          {t("createBudgetTitle", {
            month: monthName,
            year: current.year,
          })}
        </h2>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-white/80 sm:text-base">
          {t("createBudgetDescription")}
        </p>

        <button
          type="button"
          onClick={() => openModal("blank")}
          className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#F5C542] px-6 py-3 text-sm font-semibold text-[#2D2A26] transition hover:bg-[#efbe2f]"
        >
          {t("createBudgetCta")}
          <ArrowRight className="h-4 w-4" />
        </button>

        <div className="mt-8 border-t border-white/20 pt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-white/60">
            {t("quickStartLabel")}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {presets.map((item) => (
              <button
                key={item.key}
                type="button"
                disabled={item.disabled}
                title={item.disabled ? t("noPreviousMonthBudget") : undefined}
                onClick={() => openModal(item.key)}
                className="w-full whitespace-nowrap rounded-full bg-white/10 px-3 py-2 text-xs font-medium text-white transition enabled:hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-4 sm:text-sm"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-3xl border border-border bg-white p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-primary">
            <Compass className="h-6 w-6" />
          </span>
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
            {t("calculatorBadge")}
          </span>
        </div>

        <h2 className="mt-5 text-2xl font-bold text-foreground">
          {t("calculatorTitle")}
        </h2>
        <p className="mt-3 max-w-3xl text-sm text-muted-foreground">
          {t("calculatorDescription")}
        </p>

        <div className="mt-6">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("savedTripsLabel")}
          </p>

          {tripsQuery.isPending ? (
            <p className="mt-3 text-sm text-muted-foreground">
              {t("loadingTrips")}
            </p>
          ) : visibleTrips.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {visibleTrips.map((trip, index) => (
                <Link
                  key={`${trip.title}-${index}`}
                  href={`/${locale}/trips`}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-sm text-foreground transition hover:bg-muted/50"
                >
                  <Plane className="h-4 w-4 text-primary" />
                  <span>{trip.title}</span>
                  <span className="text-muted-foreground">
                    · {formatCurrency(trip.total)}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <Link
              href={`/${locale}/calculator`}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition hover:bg-muted/50"
            >
              <Plus className="h-4 w-4" />
              {t("createFirstTrip")}
            </Link>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href={`/${locale}/calculator`}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            {t("openCalculator")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href={`/${locale}/trips`}
            className="inline-flex items-center justify-center rounded-xl border border-border px-6 py-3 text-sm font-semibold text-foreground transition hover:bg-muted sm:w-auto"
          >
            {t("allTrips")}
          </Link>
        </div>
      </section>

      <HomeBenefits />

      <CreateBudgetModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        preset={preset}
        savedTrips={savedTrips}
      />
    </main>
  );
}
