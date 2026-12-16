"use client";

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Card, CardContent } from "@/components/UI/card";

const scenarioIds = ["classic", "previous", "scratch"] as const;

export function EmptyState() {
  const t = useTranslations("Dashboard.empty");

  return (
    <Card className="border-dashed border-[#DDD6CA] bg-white/60">
      <CardContent className="px-6 py-14 sm:px-10">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#F0EBE2] text-primary">
            <Plus className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-foreground">
            {t("title")}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            {t("description")}
          </p>

          <div className="mt-10 grid gap-5 text-left md:grid-cols-3">
            {scenarioIds.map((scenarioId) => (
              <button
                key={scenarioId}
                type="button"
                className="group rounded-2xl border border-border bg-white p-6 text-left shadow-[0_2px_10px_rgba(31,77,63,0.03)] transition hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_8px_24px_rgba(31,77,63,0.08)]"
              >
                <span className="inline-flex rounded-md bg-muted px-2 py-1 text-[10px] font-semibold tracking-[0.12em] text-muted-foreground">
                  {t(`scenarios.${scenarioId}.badge`)}
                </span>
                <h3 className="mt-4 text-xl font-semibold text-foreground">
                  {t(`scenarios.${scenarioId}.title`)}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {t(`scenarios.${scenarioId}.description`)}
                </p>
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
