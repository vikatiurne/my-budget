import {
  DEFAULT_RATES,
  type Currency,
  type Rates,
} from "@/components/travelCalculator/currency";

export type RateCurrency = Exclude<Currency, "UAH">;

export const RATE_CURRENCIES: RateCurrency[] = ["EUR", "USD", "PLN"];

const STORAGE_KEY = "my-budget:travel-rates";

function isValidRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function loadStoredRates(): Rates | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Record<Currency, unknown>>;
    if (
      isValidRate(parsed.EUR) &&
      isValidRate(parsed.USD) &&
      isValidRate(parsed.PLN)
    ) {
      return {
        UAH: 1,
        EUR: parsed.EUR,
        USD: parsed.USD,
        PLN: parsed.PLN,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function storeRates(rates: Rates): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        UAH: 1,
        EUR: rates.EUR,
        USD: rates.USD,
        PLN: rates.PLN,
      })
    );
  } catch {
    // storage may be unavailable (private mode) — rates still work in memory
  }
}

export function mergeRates(partial: Partial<Record<RateCurrency, number>>): Rates {
  return {
    UAH: 1,
    EUR: isValidRate(partial.EUR) ? partial.EUR : DEFAULT_RATES.EUR,
    USD: isValidRate(partial.USD) ? partial.USD : DEFAULT_RATES.USD,
    PLN: isValidRate(partial.PLN) ? partial.PLN : DEFAULT_RATES.PLN,
  };
}

export async function fetchNbuRates(): Promise<
  Partial<Record<RateCurrency, number>>
> {
  const res = await fetch("/api/currency-rates", { cache: "no-store" });
  if (!res.ok) throw new Error("NBU request failed");
  const data = (await res.json()) as {
    rates?: Partial<Record<RateCurrency, unknown>>;
  };
  if (!data.rates) throw new Error("NBU payload is empty");

  const result: Partial<Record<RateCurrency, number>> = {};
  for (const currency of RATE_CURRENCIES) {
    const value = data.rates[currency];
    if (isValidRate(value)) result[currency] = value;
  }
  if (Object.keys(result).length === 0) throw new Error("NBU payload is invalid");
  return result;
}
