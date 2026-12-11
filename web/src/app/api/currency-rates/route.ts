import { NextResponse } from "next/server";

interface NbuRateRow {
  CurrencyCodeL?: unknown;
  Amount?: unknown;
  Units?: unknown;
}

const NBU_URL = "https://bank.gov.ua/NBU_Exchange/exchange?json";
const WANTED = ["EUR", "USD", "PLN"] as const;
type WantedCurrency = (typeof WANTED)[number];

export const revalidate = 3600;

export async function GET() {
  try {
    const res = await fetch(NBU_URL, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      throw new Error(`NBU responded with ${res.status}`);
    }

    const payload: unknown = await res.json();
    if (!Array.isArray(payload)) {
      throw new Error("Unexpected NBU payload");
    }

    const rates: Partial<Record<WantedCurrency, number>> = {};

    for (const row of payload as NbuRateRow[]) {
      const code = row?.CurrencyCodeL;
      if (typeof code !== "string" || !WANTED.includes(code as WantedCurrency)) {
        continue;
      }

      const amount = Number(row.Amount);
      const units = Number(row.Units);
      if (!Number.isFinite(amount) || amount <= 0) continue;

      const perUnit = amount / (Number.isFinite(units) && units > 0 ? units : 1);
      rates[code as WantedCurrency] = Number(perUnit.toFixed(4));
    }

    if (Object.keys(rates).length === 0) {
      throw new Error("No matching currencies in NBU payload");
    }

    return NextResponse.json({
      rates,
      source: "NBU",
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        error: "NBU_UNAVAILABLE",
        message: "Failed to fetch NBU exchange rates",
      },
      { status: 502 }
    );
  }
}
