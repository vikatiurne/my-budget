"use client";

import { useTranslations } from "next-intl";
import { RotateCcw } from "lucide-react";
import { Dialog, DialogContent } from "@/components/UI/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/UI/sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { formatMoney } from "@/components/travelCalculator/currency";
import type { ICalculationInfo } from "@/types/types";
import {
  formatTripDate,
  perDayTotal,
  perPersonTotal,
  topCategories,
  tripCurrency,
  wholeTotal,
} from "./travelsListUtils";

interface ComparePanelProps {
  trips: ICalculationInfo[];
  locale: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClear: () => void;
}

interface CompareRow {
  label: string;
  render: (trip: ICalculationInfo) => string;
}

export function ComparePanel({
  trips,
  locale,
  open,
  onOpenChange,
  onClear,
}: ComparePanelProps) {
  const t = useTranslations("Travels.compare");
  const tc = useTranslations("TravelCalculator.categories");
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [left, right] = trips;

  if (!left || !right) return null;

  const categoryLabel = (trip: ICalculationInfo) => {
    const [top] = topCategories(trip, 1);
    return top ? `${tc(top.key)} · ${Math.round(top.share * 100)}%` : "—";
  };

  const rows: CompareRow[] = [
    {
      label: t("total"),
      render: (trip) => formatMoney(wholeTotal(trip), tripCurrency(trip)),
    },
    {
      label: t("perPerson"),
      render: (trip) => formatMoney(perPersonTotal(trip), tripCurrency(trip)),
    },
    {
      label: t("perDay"),
      render: (trip) => formatMoney(perDayTotal(trip), tripCurrency(trip)),
    },
    {
      label: t("travelers"),
      render: (trip) => String(Math.max(1, trip.travelers ?? 1)),
    },
    { label: t("days"), render: (trip) => String(Math.max(1, trip.days ?? 1)) },
    { label: t("topCategory"), render: categoryLabel },
    { label: t("date"), render: (trip) => formatTripDate(trip, locale, true) },
  ];

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          closeLabel={t("close")}
          overlayLabel={t("close")}
          className="max-h-[90vh] overflow-y-auto rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <div className="flex items-center justify-between gap-2">
              <SheetTitle className="min-w-0 truncate text-base">
                {t("title")}
              </SheetTitle>
              <button
                type="button"
                onClick={onClear}
                className="mr-1 inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground transition hover:text-foreground"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {t("clearShort")}
              </button>
            </div>
          </SheetHeader>

          <div className="flex flex-col gap-4">
            {trips.map((trip) => (
              <section
                key={trip._id}
                className="rounded-2xl border border-border bg-white p-4 shadow-sm"
              >
                <h3 className="text-base font-bold text-foreground">
                  {trip.title}
                </h3>
                <dl className="mt-3">
                  {rows.map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 border-b border-border py-2 last:border-b-0"
                    >
                      <dt className="text-xs text-muted-foreground">
                        {row.label}
                      </dt>
                      <dd className="text-right text-sm font-semibold text-foreground">
                        {row.render(trip)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent maxWidth="max-w-3xl">
        <div className="overflow-hidden rounded-2xl bg-[#1F4D3F] text-white">
          <div className="flex items-center justify-between gap-3 border-b border-white/15 px-5 py-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide">
              {t("title")}
            </h2>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 text-xs text-white/70 transition hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t("clear")}
            </button>
          </div>

          <div className="max-h-[65vh] overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-[#1F4D3F]">
                <tr className="text-left text-white/70">
                  <th className="px-5 py-3 font-medium" />
                  <th className="px-4 py-3 font-semibold">{left.title}</th>
                  <th className="px-4 py-3 font-semibold">{right.title}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const leftValue = row.render(left);
                  const rightValue = row.render(right);
                  return (
                    <tr key={row.label} className="border-t border-white/10">
                      <td className="px-5 py-2.5 text-white/70">
                        {row.label}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {leftValue}
                      </td>
                      <td className="px-4 py-2.5 font-semibold">
                        {rightValue}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
