import { NextResponse } from "next/server";
import { getStore } from "../_store";
import type { Transaction } from "@/lib/types";

export async function GET() {
  const store = getStore();
  return NextResponse.json(store.transactions);
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<Omit<Transaction, "id" | "date">>;
  const amount = Number(body.amount);
  const title = (body.title ?? "").trim();
  const category = (body.category ?? "").trim();
  const categoryIcon = (body.categoryIcon ?? "•").trim();

  if (!amount || amount <= 0 || !category) {
    return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
  }

  const store = getStore();
  const tx: Transaction = {
    id: String(Date.now()),
    title: title || category,
    category,
    categoryIcon,
    amount,
    date: new Date().toISOString(),
  };

  store.transactions.unshift(tx);
  store.budget.currentExpenses += amount;
  store.budget.freePool = Math.max(0, store.budget.freePool - amount);

  return NextResponse.json(tx, { status: 201 });
}
