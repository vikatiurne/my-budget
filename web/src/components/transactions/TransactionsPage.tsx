"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useBudgetData } from "@/lib/hooks/useBudgetData";
import { getMonthName } from "@/utils/date";
import { formatCurrency, formatDate } from "@/lib/format";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, getCategoryIcon } from "@/lib/categories";
import { useCategoryLabel } from "@/lib/useCategoryLabel";
import { useDeleteTransaction } from "@/lib/hooks/useBudgetData";
import { useDeleteIncome } from "@/lib/hooks/useIncomes";
import { Link } from "@/i18n/navigation";
import type { Transaction } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/UI/card";
import { Badge } from "@/components/UI/badge";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { cn } from "@/lib/utils";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { ErrorState } from "@/components/dashboard/ErrorState";

type OperationTab = "all" | "expense" | "income";

interface CategoryOption {
  value: string;
  label: string;
  group?: "expense" | "income";
}

function CategorySelect({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  options: CategoryOption[];
  placeholder: string;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);

  const selected = options.find((o) => o.value === value);
  const label = selected?.label ?? placeholder;
  const expenseOptions = options.filter((o) => o.group === "expense");
  const incomeOptions = options.filter((o) => o.group === "income");
  const plainOptions = options.filter((o) => !o.group);

  function renderOption(opt: CategoryOption) {
    const isSelected = opt.value === value;
    return (
      <button
        key={opt.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        onClick={() => {
          onChange(opt.value);
          setOpen(false);
        }}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition",
          isSelected ? "bg-primary/10 font-medium text-primary" : "text-foreground hover:bg-muted"
        )}
      >
        <span className="truncate">{opt.label}</span>
        {isSelected && <Check className="h-4 w-4 shrink-0" />}
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-11 w-full items-center justify-between rounded-xl border border-border bg-white px-4 py-2 text-left text-sm text-foreground outline-none transition",
          "focus:border-primary focus:ring-2 focus:ring-ring/20",
          open && "border-primary ring-2 ring-ring/20"
        )}
      >
        <span className={cn("truncate", !selected && "text-muted-foreground")}>{label}</span>
        <ChevronDown className={cn("ml-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <>
          <button type="button" className="fixed inset-0 z-20 cursor-default" aria-label="close" onClick={() => setOpen(false)} />
          <div
            role="listbox"
            className="absolute z-30 mt-1 max-h-72 w-full min-w-[220px] overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-xl"
          >
            {plainOptions.map(renderOption)}
            {expenseOptions.length > 0 && (
              <>
                <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Витрати</div>
                {expenseOptions.map(renderOption)}
              </>
            )}
            {incomeOptions.length > 0 && (
              <>
                <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Доходи</div>
                {incomeOptions.map(renderOption)}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function TransactionsPage() {
  const t = useTranslations("Dashboard.operations");
  const locale = useLocale();
  const categoryLabel = useCategoryLabel();
  const { operations, budgetId, budget, isLoading, isError, error, refetch } = useBudgetData();

  const [tab, setTab] = useState<OperationTab>("all");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [page, setPage] = useState(1);
  const deleteExpense = useDeleteTransaction(budgetId ?? "");
  const deleteIncome = useDeleteIncome();

  const PAGE_SIZE = 20;

  const pendingId = deleteExpense.isPending
    ? deleteExpense.variables
    : deleteIncome.isPending
      ? deleteIncome.variables
      : null;

  const monthLabel = useMemo(() => {
    const month = budget?.month;
    if (!month) return "";
    const [year, monthNumber] = month.split("-");
    return `${getMonthName(Number(monthNumber) - 1, locale)} ${year}`;
  }, [budget?.month, locale]);

  const categoryOptions = useMemo<CategoryOption[]>(() => {
    const all: CategoryOption[] = [{ value: "all", label: t("allCategories") }];
    const seen = new Set<string>();
    for (const c of EXPENSE_CATEGORIES) {
      if (seen.has(c.label)) continue;
      seen.add(c.label);
      all.push({ value: c.label, label: c.label, group: "expense" });
    }
    for (const c of INCOME_CATEGORIES) {
      if (seen.has(c.label)) continue;
      seen.add(c.label);
      all.push({ value: c.label, label: c.label, group: "income" });
    }
    return all;
  }, [t]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return operations.filter((operation) => {
      const matchesTab = tab === "all" || operation.type === tab;
      const matchesCategory = category === "all" || operation.category === category;
      const matchesQuery =
        !q || operation.title.toLowerCase().includes(q) || operation.category.toLowerCase().includes(q);
      return matchesTab && matchesCategory && matchesQuery;
    });
  }, [operations, query, category, tab]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  useEffect(() => {
    setPage(1);
  }, [tab, query, category]);

  if (isLoading) return <DashboardSkeleton />;
  if (isError) {
    return (
      <ErrorState
        message={error instanceof Error ? error.message : undefined}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          {t("backToDashboard")}
        </Link>
      </div>

      <Card>
        <CardHeader className="gap-4 border-b border-border pb-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <CardTitle className="text-2xl font-bold">{t("allOperationsTitle")}{monthLabel ? ` — ${monthLabel}` : ""}</CardTitle>
              <p className="mt-1 text-sm text-muted-foreground">{t("records", { count: filtered.length })}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Tabs value={tab} onValueChange={(value) => setTab(value as OperationTab)}>
                <TabsList className="rounded-full bg-muted/60 p-1">
                  <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
                  <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
                  <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="relative w-full min-w-[180px] sm:w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
              </div>
              <div className="w-full sm:w-[220px]">
                <CategorySelect
                  value={category}
                  onChange={setCategory}
                  options={categoryOptions}
                  placeholder={t("allCategories")}
                  ariaLabel={t("filterAria")}
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {visible.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-muted-foreground">{t("emptyAll")}</div>
          ) : (
            <ul className="px-6">
              {visible.map((operation: Transaction, index: number) => {
                const isIncome = operation.type === "income";
                const isDeleting = pendingId === operation.id;
                const Icon = getCategoryIcon(operation.categoryIcon);
                return (
                  <li
                    key={`${operation.type}-${operation.id}-${index}`}
                    className={`flex items-center gap-4 py-4 ${index !== visible.length - 1 ? "border-b border-border" : ""} ${isDeleting ? "opacity-50" : ""}`}
                  >
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${isIncome ? "bg-[#E6F1EA] text-primary" : "bg-[#F5F0E8] text-[#5C5147]"}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{operation.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                        <Badge variant={operation.savingsFlow ? "warning" : isIncome ? "success" : "muted"} className="rounded-md px-2 py-0.5 text-[11px] font-medium">
                          {categoryLabel(operation.categoryId, operation.category)}
                        </Badge>
                        <span>{formatDate(operation.date, locale, { today: t("today"), yesterday: t("yesterday") })}</span>
                        {operation.note && operation.title !== operation.note ? <span className="truncate">{operation.note}</span> : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <p className={`whitespace-nowrap text-lg font-bold ${isIncome ? "text-primary" : "text-foreground"}`}>
                        {isIncome ? "+" : "-"}{formatCurrency(operation.amount)}
                      </p>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={isIncome ? t("deleteIncome") : t("deleteExpense")}
                        onClick={() => (isIncome ? deleteIncome.mutate(operation.id) : deleteExpense.mutate(operation.id))}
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

        <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-4">
          <p className="text-sm text-muted-foreground">{t("page", { page: safePage, total: pageCount })}</p>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1}>
              <ChevronLeft className="h-4 w-4" />
              {t("prev")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={safePage >= pageCount}>
              {t("next")}
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </main>
  );
}
