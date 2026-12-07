import type { BudgetData, DailyChartPoint, Transaction } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  if (!response.ok) {
    let message = response.statusText;
    try {
      const data = (await response.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // ignore json parse errors
    }
    throw new Error(message || "Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export type CreateTransactionPayload = Omit<Transaction, "id" | "date">;

export function getBudget(): Promise<BudgetData> {
  return request<BudgetData>("/api/budget");
}

export function getTransactions(): Promise<Transaction[]> {
  return request<Transaction[]>("/api/transactions");
}

export function getChartData(): Promise<DailyChartPoint[]> {
  return request<DailyChartPoint[]>("/api/chart");
}

export function createTransaction(payload: CreateTransactionPayload): Promise<Transaction> {
  return request<Transaction>("/api/transactions", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteTransaction(id: string): Promise<void> {
  return request<void>(`/api/transactions/${id}`, {
    method: "DELETE",
  });
}
