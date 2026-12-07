"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/UI/card";
import { Badge } from "@/components/UI/badge";
import { Input } from "@/components/UI/input";
import { Button } from "@/components/UI/button";
import { Select } from "@/components/UI/select";
import { useDeleteTransaction } from "@/lib/hooks/useBudgetData";

interface ExpensesListProps {
  transactions: Transaction[];
  budgetId: string;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
}

export function ExpensesList({ transactions, budgetId, selectedCategory, onCategoryChange }: ExpensesListProps) {
  const [query, setQuery] = useState("");
  const deleteMutation = useDeleteTransaction(budgetId);
  const pendingId = deleteMutation.isPending ? deleteMutation.variables : null;

  const categories = useMemo(() => {
    const seen = new Set<string>();
    return transactions
      .filter((t) => {
        if (seen.has(t.category)) return false;
        seen.add(t.category);
        return true;
      })
      .map((t) => ({ value: t.category, label: `${t.categoryIcon} ${t.category}` }));
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((t) => {
      const matchesCategory = !selectedCategory || t.category === selectedCategory;
      const matchesQuery =
        !q || t.title.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [transactions, query, selectedCategory]);

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <CardTitle className="text-2xl font-bold">Операції за період</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">Записів: {filtered.length}</p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:flex-row lg:max-w-[520px]">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Пошук за назвою..."
                className="pl-9"
              />
            </div>
            <div className="sm:w-[220px]">
              <Select
                value={selectedCategory ?? "all"}
                onChange={(e) => onCategoryChange(e.target.value === "all" ? null : e.target.value)}
                aria-label="Фільтр категорії"
              >
                <option value="all">Усі категорії</option>
                {categories.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">
            Немає витрат за цей період
          </div>
        ) : (
          <ul className="px-6">
            {filtered.map((t, index) => {
              const isDeleting = pendingId === t.id;
              return (
                <li
                  key={t.id}
                  className={`flex items-center gap-4 py-4 ${index !== filtered.length - 1 ? "border-b border-border" : ""} ${isDeleting ? "opacity-50" : ""}`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#F5F0E8] text-xl">
                    {t.categoryIcon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{t.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                      <Badge className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {t.category}
                      </Badge>
                      <span>{formatDate(t.date)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="whitespace-nowrap text-lg font-bold text-foreground">-{formatCurrency(t.amount)}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Видалити витрату"
                      onClick={() => deleteMutation.mutate(t.id)}
                      disabled={isDeleting || !budgetId}
                      className="text-muted-foreground hover:text-accent"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
