"use client";

import { useState } from "react";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { useCreateTransaction } from "@/lib/hooks/useBudgetData";

interface DailyLimitCardProps {
  dailyLimit: number;
  freePool: number;
  daysLeft: number;
  budgetId: string;
}

const categories = [
  { label: "Продукти", icon: "🛒" },
  { label: "Кафе та кава", icon: "☕" },
  { label: "Транспорт", icon: "🚕" },
  { label: "Дім та побут", icon: "🏠" },
  { label: "Дозвілля", icon: "🎟" },
];

export function DailyLimitCard({ dailyLimit, freePool, daysLeft, budgetId }: DailyLimitCardProps) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(categories[0].label);
  const [note, setNote] = useState("");
  const createTransaction = useCreateTransaction(budgetId);

  const selected = categories.find((c) => c.label === category) ?? categories[0];
  const progress = 0.72;
  const radius = 78;
  const circumference = Math.PI * radius;
  const dash = circumference * progress;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0 || createTransaction.isPending || !budgetId) return;
    createTransaction.mutate(
      { amount: value, category: selected.label, categoryIcon: selected.icon, note: note.trim() },
      {
        onSuccess: () => {
          setAmount("");
          setNote("");
        },
      }
    );
  }

  return (
    <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-[0_10px_30px_rgba(31,77,63,0.18)] sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-white/5" />

      <div className="relative flex flex-col gap-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em]">
                <span className="h-2 w-2 rounded-full bg-[#F5C542]" />
                БЕЗПЕЧНИЙ ДЕННИЙ ЛІМІТ
              </div>
              <p className="text-sm text-white/75">Залишилось {daysLeft} дні</p>
            </div>

            <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row sm:items-end">
              <div className="relative flex h-[150px] w-[260px] items-end justify-center">
                <svg viewBox="0 0 200 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
                  <path d="M 22 100 A 78 78 0 0 1 178 100" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth={10} strokeLinecap="round" />
                  <path d="M 22 100 A 78 78 0 0 1 178 100" fill="none" stroke="#F5C542" strokeWidth={10} strokeLinecap="round" strokeDasharray={`${dash} ${circumference}`} />
                </svg>
                <div className="relative pb-1 text-center">
                  <div className="flex items-end justify-center gap-2">
                    <span className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">
                      {new Intl.NumberFormat("uk-UA").format(dailyLimit)}
                    </span>
                    <span className="mb-1 text-2xl font-semibold">₴</span>
                  </div>
                  <p className="mt-2 text-base text-white/70">/день</p>
                </div>
              </div>

              <div className="pb-2 text-center sm:text-left">
                <p className="text-sm text-white/70">Вільний пул до кінця місяця:</p>
                <p className="mt-1 text-2xl font-semibold">{formatCurrency(freePool)}</p>
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-2xl bg-white p-4 text-foreground shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="lg:w-[140px]">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Сума, ₴</label>
              <Input type="number" min="0" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" className="h-12" />
            </div>

            <div className="lg:w-[210px]">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Категорія</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base">{selected.icon}</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-12 w-full appearance-none rounded-xl border border-border bg-white pl-10 pr-9 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/20"
                >
                  {categories.map((c) => (
                    <option key={c.label} value={c.label}>{c.label}</option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">▾</span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Нотатка</label>
              <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Нотатка (наприклад: обід, аптека...)" className="h-12" />
            </div>

            <div className="lg:pt-5">
              <Button
                type="submit"
                disabled={createTransaction.isPending || !budgetId}
                className="h-12 w-full bg-[#F5C542] px-8 text-[#2D2A26] hover:bg-[#efbe2f] lg:w-auto"
              >
                {createTransaction.isPending ? "Зберігаємо..." : "Додати"}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
