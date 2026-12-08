export type Currency = "UAH" | "EUR" | "USD" | "PLN";

export const CURRENCIES: Currency[] = ["UAH", "EUR", "USD", "PLN"];

export const CURRENCY_SYMBOLS: Record<Currency, string> = {
  UAH: "₴",
  EUR: "€",
  USD: "$",
  PLN: "zł",
};

export type Rates = Record<Currency, number>;

export const DEFAULT_RATES: Rates = {
  UAH: 1,
  EUR: 46.2,
  USD: 42.5,
  PLN: 10.6,
};

export function convert(
  amount: number,
  from: Currency,
  to: Currency,
  rates: Rates
): number {
  if (from === to) return amount;
  const fromRate = rates[from] || 1;
  const toRate = rates[to] || 1;
  return (amount * fromRate) / toRate;
}

export function formatMoney(value: number, currency: Currency): string {
  const formatted = new Intl.NumberFormat("uk-UA", {
    maximumFractionDigits: 0,
  }).format(Math.round(value));
  return `${formatted} ${CURRENCY_SYMBOLS[currency]}`;
}
