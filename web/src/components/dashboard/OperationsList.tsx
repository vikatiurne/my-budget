'use client';

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import type { Transaction } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { getMonthName } from "@/utils/date";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryIcon,
} from "@/lib/categories";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/UI/card";
import { Badge } from "@/components/UI/badge";
import { Input } from "@/components/UI/input";
import { Button } from "@/components/UI/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/UI/sheet";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useDeleteIncome } from "@/lib/hooks/useIncomes";
import { useDeleteTransaction } from "@/lib/hooks/useBudgetData";
import { useCategoryLabel } from "@/lib/useCategoryLabel";

type OperationTab = "all" | "expense" | "income";

interface OperationsListProps {
  operations: Transaction[];
  budgetId: string;
  month: string;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
}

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
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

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
        ref={triggerRef}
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
        <div
          ref={listRef}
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
      )}
    </div>
  );
}

export function OperationsList({
  operations,
  budgetId,
  month,
  selectedCategory,
  onCategoryChange,
}: OperationsListProps) {
  const t = useTranslations("Dashboard.operations");
  const locale = useLocale();
  const router = useRouter();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const categoryLabel = useCategoryLabel();
  const [tab, setTab] = useState<OperationTab>("all");
  const [query, setQuery] = useState("");
  const [allOpen, setAllOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<OperationTab>("all");
  const [sheetQuery, setSheetQuery] = useState("");
  const [sheetCategory, setSheetCategory] = useState<string>("all");
  const [sheetPage, setSheetPage] = useState(1);
  const deleteExpense = useDeleteTransaction(budgetId);
  const deleteIncome = useDeleteIncome();

  const PAGE_SIZE = 10;
  const SHEET_PAGE_SIZE = 20;

  useEffect(() => {
    onCategoryChange(null);
  }, [tab, onCategoryChange]);

  const pendingId = deleteExpense.isPending
    ? deleteExpense.variables
    : deleteIncome.isPending
      ? deleteIncome.variables
      : null;

  const monthLabel = useMemo(() => {
    const [year, monthNumber] = month.split("-");
    return `${getMonthName(Number(monthNumber) - 1, locale)} ${year}`;
  }, [locale, month]);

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
      const matchesCategory = !selectedCategory || operation.category === selectedCategory;
      const matchesQuery =
        !q ||
        operation.title.toLowerCase().includes(q) ||
        operation.category.toLowerCase().includes(q);
      return matchesTab && matchesCategory && matchesQuery;
    });
  }, [operations, query, selectedCategory, tab]);

  const visible = useMemo(() => filtered.slice(0, PAGE_SIZE), [filtered]);
  const hasMore = filtered.length > PAGE_SIZE;

  const sheetFiltered = useMemo(() => {
    const q = sheetQuery.trim().toLowerCase();
    return operations.filter((operation) => {
      const matchesTab = sheetTab === "all" || operation.type === sheetTab;
      const matchesCategory = sheetCategory === "all" || operation.category === sheetCategory;
      const matchesQuery =
        !q ||
        operation.title.toLowerCase().includes(q) ||
        operation.category.toLowerCase().includes(q);
      return matchesTab && matchesCategory && matchesQuery;
    });
  }, [operations, sheetQuery, sheetCategory, sheetTab]);

  const sheetPageCount = Math.max(1, Math.ceil(sheetFiltered.length / SHEET_PAGE_SIZE));
  const safeSheetPage = Math.min(sheetPage, sheetPageCount);
  const sheetVisible = useMemo(() => {
    const start = (safeSheetPage - 1) * SHEET_PAGE_SIZE;
    return sheetFiltered.slice(start, start + SHEET_PAGE_SIZE);
  }, [sheetFiltered, safeSheetPage]);

  useEffect(() => {
    setSheetPage(1);
  }, [sheetTab, sheetQuery, sheetCategory, allOpen]);

  function handleShowAll() {
    if (isMobile) {
      setSheetTab(tab);
      setSheetQuery(query);
      setSheetCategory(selectedCategory ?? "all");
      setSheetPage(1);
      setAllOpen(true);
      return;
    }
    router.push("/transactions");
  }

  const emptyText =
    tab === "expense" ? t("emptyExpense") : tab === "income" ? t("emptyIncome") : t("emptyAll");

  function renderOperationRow(operation: Transaction, index: number, list: Transaction[]) {
    const isIncome = operation.type === "income";
    const isDeleting = pendingId === operation.id;
    const Icon = getCategoryIcon(operation.categoryIcon);
    return (
      <li
        key={`${operation.type}-${operation.id}-${index}`}
        className={`flex items-center gap-4 py-4 ${
          index !== list.length - 1 ? "border-b border-border" : ""
        } ${isDeleting ? "opacity-50" : ""}`}
      >
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${
            isIncome ? "bg-[#E6F1EA] text-primary" : "bg-[#F5F0E8] text-[#5C5147]"
          }`}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-foreground">{operation.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge
              variant={operation.savingsFlow ? "warning" : isIncome ? "success" : "muted"}
              className="rounded-md px-2 py-0.5 text-[11px] font-medium"
            >
              {categoryLabel(operation.categoryId, operation.category)}
            </Badge>
            <span>
              {formatDate(operation.date, locale, { today: t("today"), yesterday: t("yesterday") })}
            </span>
            {operation.note && operation.title !== operation.note ? (
              <span className="truncate">{operation.note}</span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className={`whitespace-nowrap text-lg font-bold ${isIncome ? "text-primary" : "text-foreground"}`}>
            {isIncome ? "+" : "-"}
            {formatCurrency(operation.amount)}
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
  }

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-5">
        {/* Desktop >=lg: single row */}
        <div className="hidden flex-col gap-4 lg:flex lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <CardTitle className="text-2xl font-bold">{t("title", { month: monthLabel })}</CardTitle>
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
            <div className="relative w-[180px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
            </div>
            <div className="w-[220px]">
              <CategorySelect
                value={selectedCategory ?? "all"}
                onChange={(v) => onCategoryChange(v === "all" ? null : v)}
                options={categoryOptions}
                placeholder={t("allCategories")}
                ariaLabel={t("filterAria")}
              />
            </div>
          </div>
        </div>

        {/* Tablet md..lg: 2 rows */}
        <div className="hidden flex-col gap-4 md:flex lg:hidden">
          <div>
            <CardTitle className="text-2xl font-bold">{t("title", { month: monthLabel })}</CardTitle>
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
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
            </div>
            <div className="w-[220px]">
              <CategorySelect
                value={selectedCategory ?? "all"}
                onChange={(v) => onCategoryChange(v === "all" ? null : v)}
                options={categoryOptions}
                placeholder={t("allCategories")}
                ariaLabel={t("filterAria")}
              />
            </div>
          </div>
        </div>

        {/* Mobile <md: 3 rows */}
        <div className="flex flex-col gap-3 md:hidden">
          <div>
            <CardTitle className="text-2xl font-bold">{t("title", { month: monthLabel })}</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">{t("records", { count: filtered.length })}</p>
          </div>
          <div className="-mx-1 overflow-x-auto px-1">
            <Tabs value={tab} onValueChange={(value) => setTab(value as OperationTab)}>
              <TabsList className="inline-flex w-max rounded-full bg-muted/60 p-1">
                <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
                <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
                <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
            </div>
            <div className="min-w-0 flex-1">
              <CategorySelect
                value={selectedCategory ?? "all"}
                onChange={(v) => onCategoryChange(v === "all" ? null : v)}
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
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">{emptyText}</div>
        ) : (
          <ul className="px-6">{visible.map((operation, index) => renderOperationRow(operation, index, visible))}</ul>
        )}
        {hasMore && (
          <div className="border-t border-border px-6 py-4">
            <Button variant="outline" className="w-full sm:w-auto" onClick={handleShowAll}>
              {t("showAll")}
            </Button>
          </div>
        )}
      </CardContent>

      <Sheet open={allOpen} onOpenChange={setAllOpen}>
        <SheetContent side="bottom" className="h-[90vh] max-h-[90vh] rounded-t-3xl p-0">
          <div className="flex h-full min-h-0 flex-col">
            <SheetHeader className="border-b border-border px-5 py-5 pr-12">
              <SheetTitle className="text-2xl font-bold">{t("allOperationsTitle")}</SheetTitle>
              <SheetDescription>{t("records", { count: sheetFiltered.length })}</SheetDescription>
            </SheetHeader>

            <div className="space-y-3 border-b border-border px-5 py-4">
              <div className="-mx-1 overflow-x-auto px-1">
                <Tabs value={sheetTab} onValueChange={(value) => setSheetTab(value as OperationTab)}>
                  <TabsList className="inline-flex w-max rounded-full bg-muted/60 p-1">
                    <TabsTrigger value="all">{t("tabAll")}</TabsTrigger>
                    <TabsTrigger value="expense">{t("tabExpense")}</TabsTrigger>
                    <TabsTrigger value="income">{t("tabIncome")}</TabsTrigger>
                  </TabsList>
                </Tabs>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={sheetQuery} onChange={(e) => setSheetQuery(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
                </div>
                <div className="sm:w-[240px]">
                  <CategorySelect
                    value={sheetCategory}
                    onChange={setSheetCategory}
                    options={categoryOptions}
                    placeholder={t("allCategories")}
                    ariaLabel={t("filterAria")}
                  />
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5">
              {sheetVisible.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">{t("emptyAll")}</div>
              ) : (
                <ul>{sheetVisible.map((operation, index) => renderOperationRow(operation, index, sheetVisible))}</ul>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
              <p className="text-sm text-muted-foreground">{t("page", { page: safeSheetPage, total: sheetPageCount })}</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setSheetPage((p) => Math.max(1, p - 1))} disabled={safeSheetPage <= 1}>
                  <ChevronLeft className="h-4 w-4" />
                  {t("prev")}
                </Button>
                <Button variant="outline" size="sm" onClick={() => setSheetPage((p) => Math.min(sheetPageCount, p + 1))} disabled={safeSheetPage >= sheetPageCount}>
                  {t("next")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </Card>
  );
}
