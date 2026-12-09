"use client";

import { CalendarDays, Cloud, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

const cards = [
  {
    key: "dailyLimit",
    icon: Sun,
  },
  {
    key: "history",
    icon: CalendarDays,
  },
  {
    key: "cloud",
    icon: Cloud,
  },
] as const;

export function HomeBenefits() {
  const t = useTranslations("Landing.benefits");

  return (
    <section className="mt-6 grid gap-4 md:grid-cols-3">
      {cards.map(({ key, icon: Icon }) => (
        <article
          key={key}
          className="rounded-3xl border border-border bg-white p-6"
        >
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="h-6 w-6" />
          </span>
          <h3 className="mt-5 text-lg font-bold text-foreground">
            {t(`${key}Title`)}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {t(`${key}Text`)}
          </p>
        </article>
      ))}
    </section>
  );
}
