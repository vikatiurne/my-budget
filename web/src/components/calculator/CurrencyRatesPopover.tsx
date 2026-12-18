"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Coins, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Separator } from "@/components/UI/separator";
import {
  CURRENCY_SYMBOLS,
  type Rates,
} from "@/components/travelCalculator/currency";
import {
  RATE_CURRENCIES,
  fetchNbuRates,
  mergeRates,
  type RateCurrency,
} from "./rates";

interface CurrencyRatesPopoverProps {
  rates: Rates;
  onRateChange: (currency: RateCurrency, value: number) => void;
  onRatesLoaded: (rates: Rates) => void;
  label: string;
}

function toDraft(rates: Rates): Record<RateCurrency, string> {
  return {
    EUR: String(rates.EUR),
    USD: String(rates.USD),
    PLN: String(rates.PLN),
  };
}

export function CurrencyRatesPopover({
  rates,
  onRateChange,
  onRatesLoaded,
  label,
}: CurrencyRatesPopoverProps) {
  const t = useTranslations("CurrencyRates");
  const containerRef = useRef<HTMLDivElement>(null);
  const ratesRef = useRef(rates);
  ratesRef.current = rates;

  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<RateCurrency, string>>(() =>
    toDraft(rates)
  );
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDraft(toDraft(ratesRef.current));
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleChange(currency: RateCurrency, value: string) {
    setDraft((prev) => ({ ...prev, [currency]: value }));
    const parsed = Number.parseFloat(value.replace(",", "."));
    if (Number.isFinite(parsed) && parsed > 0) {
      onRateChange(currency, parsed);
    }
  }

  async function handleRefresh() {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const remote = await fetchNbuRates();
      if (
        remote.EUR === undefined ||
        remote.USD === undefined ||
        remote.PLN === undefined
      ) {
        throw new Error("Incomplete NBU rates");
      }
      const next = mergeRates(remote);
      onRatesLoaded(next);
      setDraft(toDraft(next));
      toast.success(t("updated"));
    } catch {
      toast.error(t("error"));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full sm:w-auto">
      <Button
        type="button"
        variant="secondary"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="w-full justify-center sm:w-auto"
      >
        <Coins className="h-4 w-4" />
        {label}
      </Button>

      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-border bg-white p-4 shadow-lg sm:left-auto sm:right-0">
          <p className="text-sm font-semibold text-foreground">{t("title")}</p>

          <div className="mt-4 space-y-3">
            {RATE_CURRENCIES.map((currency) => (
              <div
                key={currency}
                className="flex items-center justify-between gap-3"
              >
                <label
                  htmlFor={`rate-${currency}`}
                  className="text-sm text-muted-foreground"
                >
                  {`1 ${currency} (${CURRENCY_SYMBOLS[currency]}) =`}
                </label>
                <div className="flex items-center gap-2">
                  <div className="w-24">
                    <Input
                      id={`rate-${currency}`}
                      type="number"
                      step="0.01"
                      min="0.01"
                      inputMode="decimal"
                      value={draft[currency]}
                      onChange={(event) =>
                        handleChange(currency, event.target.value)
                      }
                      className="h-9! text-right"
                    />
                  </div>
                  <span className="text-sm text-muted-foreground">₴</span>
                </div>
              </div>
            ))}
          </div>

          <Separator className="my-3" />

          <p className="text-xs text-muted-foreground">{t("hint")}</p>

          <Button
            type="button"
            variant="outline"
            className="mt-3 w-full"
            onClick={handleRefresh}
            disabled={isLoading}
          >
            <RefreshCw
              className={isLoading ? "h-4 w-4 animate-spin" : "h-4 w-4"}
            />
            {t("refresh")}
          </Button>
        </div>
      )}
    </div>
  );
}
