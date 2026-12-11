"use client";

import { CalendarDays, Cloud, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

const cards = [
  {
    key: "dailyLimit",
    icon: Sun,
    cardClass: "border border-border bg-white",
    iconClass: "bg-primary/10 text-primary",
  },
  {
    key: "history",
    icon: CalendarDays,
    cardClass: "border border-border bg-white",
    iconClass: "bg-primary/10 text-primary",
  },
  {
    key: "cloud",
    icon: Cloud,
    cardClass: "border border-border bg-white",
    iconClass: "bg-primary/10 text-primary",
  },
] as const;

export default function Benefits() {
  const t = useTranslations("Landing.benefits");

  return (
    <section className="mt-12 sm:mt-16">
      <div className="max-w-3xl">
        <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl">
          {t("title")}
        </h2>
        <p className="mt-3 text-base text-muted-foreground">{t("subtitle")}</p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {cards.map(({ key, icon: Icon, cardClass, iconClass }) => (
          <article key={key} className={`rounded-3xl p-6 ${cardClass}`}>
            <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${iconClass}`}>
              <Icon className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-lg font-bold text-foreground">{t(`${key}Title`)}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{t(`${key}Text`)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
