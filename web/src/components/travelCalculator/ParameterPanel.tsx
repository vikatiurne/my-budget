"use client";

import { useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { CurrencyRatesPopover } from "@/components/calculator/CurrencyRatesPopover";
import type { RateCurrency } from "@/components/calculator/rates";
import { cn } from "@/lib/utils";
import { Counter } from "./Counter";
import {
  CURRENCIES,
  CURRENCY_SYMBOLS,
  type Currency,
  type Rates,
} from "./currency";

interface ParameterPanelProps {
  tripTitle: string;
  onTripTitleChange: (value: string) => void;
  days: number;
  onDaysChange: (value: number) => void;
  travelers: number;
  onTravelersChange: (value: number) => void;
  displayCurrency: Currency;
  onDisplayCurrencyChange: (value: Currency) => void;
  rates: Rates;
  onRateChange: (currency: RateCurrency, value: number) => void;
  onRatesLoaded: (rates: Rates) => void;
  onClearAll: () => void;
}

export function ParameterPanel({
  tripTitle,
  onTripTitleChange,
  days,
  onDaysChange,
  travelers,
  onTravelersChange,
  displayCurrency,
  onDisplayCurrencyChange,
  rates,
  onRateChange,
  onRatesLoaded,
  onClearAll,
}: ParameterPanelProps) {
  const t = useTranslations("TravelCalculator");

  return (
    <section>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t("eyebrow")}
      </p>
      <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {t("title")}
        </h1>
        <div className="gap-2 flex w-auto">
          <CurrencyRatesPopover
            rates={rates}
            onRateChange={onRateChange}
            onRatesLoaded={onRatesLoaded}
            label={t("ratesButton")}
          />
          <Button
            variant="ghost"
            onClick={onClearAll}
            className="w-full text-red-600 hover:bg-red-50 sm:w-auto bg-accent/10!"
          >
            <Trash2 className="h-4 w-4" />
            {t("clearAll")}
          </Button>
        </div>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("tripName")}
            </span>
            <Input
              value={tripTitle}
              onChange={(event) => onTripTitleChange(event.target.value)}
              placeholder={t("tripNamePlaceholder")}
              className="mt-2"
            />
          </label>
           <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("summaryCurrency")}
            </span>
            <div className="mt-2 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1 ">
              {CURRENCIES.map((currency) => (
                <button
                  key={currency}
                  type="button"
                  onClick={() => onDisplayCurrencyChange(currency)}
                  className={cn(
                    "flex w-full items-center justify-center gap-1 rounded-lg px-2 py-2 text-sm font-semibold transition",
                    displayCurrency === currency
                      ? "bg-white text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {currency} {CURRENCY_SYMBOLS[currency]}
                </button>
              ))}
            </div>
          </div>
         
        </div>

        <div className="space-y-4 flex gap-2 flex-row sm:flex-col sm:gap-0">
           <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("duration")}
            </span>
            <div className="mt-2">
              <Counter
                value={days}
                onChange={onDaysChange}
                unit={t("daysLabel", { count: days })}
              />
            </div>
          </div>
          <div>
            <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t("travelers")}
            </span>
            <div className="mt-2">
              <Counter
                value={travelers}
                onChange={onTravelersChange}
                unit={t("travelersLabel", { count: travelers })}
              />
            </div>
          </div>
         
        </div>
      </div>
    </section>
  );
}
