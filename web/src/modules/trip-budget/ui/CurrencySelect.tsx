"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { CURRENCIES, CURRENCY_SYMBOLS, type Currency } from "@/components/travelCalculator/currency";

export interface CurrencySelectProps {
  value: Currency;
  onValueChange: (value: Currency) => void;
  className?: string;
  disabled?: boolean;
}

export function CurrencySelect({
  value,
  onValueChange,
  className,
  disabled = false,
}: CurrencySelectProps) {
  return (
    <div className={cn("relative", className)}>
      <select
        value={value}
        onChange={(event) => onValueChange(event.target.value as Currency)}
        disabled={disabled}
        className={cn(
          "flex h-11 w-full appearance-none rounded-xl border border-border bg-white px-3 pr-9 py-2 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50",
          disabled && "bg-muted/50"
        )}
      >
        {CURRENCIES.map((currency) => (
          <option key={currency} value={currency}>
            {currency} {CURRENCY_SYMBOLS[currency]}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">▾</span>
    </div>
  );
}
