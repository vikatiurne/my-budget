"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight, Check } from "lucide-react";

const exampleBudget = {
  total: "38 400 ₴",
  perPersonPerDay: "4 800 ₴",
  categories: [
    { key: "hotels", amount: "16 800 ₴" },
    { key: "transport", amount: "6 400 ₴" },
    { key: "food", amount: "8 200 ₴" },
    { key: "activity", amount: "7 000 ₴" },
  ],
} as const;

export default function CalculatorTeaser() {
  const locale = useLocale();
  const t = useTranslations("Landing.calculatorTeaser");
  const href = `/${locale}/calculator`;

  return (
    <section className="mt-12 rounded-3xl bg-[#F4F8F7] p-6">
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-foreground shadow-sm">
          <Check className="h-4 w-4 text-primary" />
          {t("badge")}
        </span>

        <h2 className="mt-5 text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-5xl">
          {t("title")}
        </h2>

        <ol className="mt-6 space-y-4">
          {[1, 2, 3].map((number) => (
            <li key={number} className="flex items-start gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {number}
              </span>
              <span className="text-base text-muted-foreground">
                {t(`benefit${number}` as "benefit1" | "benefit2" | "benefit3")}
              </span>
            </li>
          ))}
        </ol>

        <Link
          href={href}
          className="mt-8 inline-flex items-center gap-2 rounded-xl bg-primary px-8 py-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
        >
          {t("cta")}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-8 rounded-2xl bg-white p-6 shadow-md">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wide text-accent">{t("previewLabel")}</span>
          <Link
            href={href}
            className="inline-flex items-center gap-1.5 rounded-full bg-muted px-4 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted/70"
          >
            {t("previewOpen")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <h3 className="mt-4 text-2xl font-bold text-foreground">{t("previewTitle")}</h3>

        <div className="mt-4 flex flex-col gap-5 rounded-xl bg-primary p-6 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <div>
            <p className="text-sm text-white/80">{t("estimatedBudget")}</p>
            <p className="mt-1 text-4xl font-bold">{exampleBudget.total}</p>
          </div>
          <div className="sm:border-l sm:border-white/20 sm:pl-8">
            <p className="text-sm text-white/80">{t("perPersonPerDayLabel")}</p>
            <p className="mt-1 text-2xl font-bold text-yellow-400">
              {exampleBudget.perPersonPerDay} {t("perPersonPerDayUnit")}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {exampleBudget.categories.map((category) => (
            <div key={category.key} className="rounded-xl border border-border bg-white p-4">
              <p className="text-sm text-muted-foreground">{t(`categories.${category.key}`)}</p>
              <p className="mt-1 text-lg font-bold text-foreground">{category.amount}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
