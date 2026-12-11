'use client';

import type { Dispatch, SetStateAction } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/UI/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { CategorySelect, type CategoryOption } from "./CategorySelect";
import { OperationRow } from "./OperationRow";
import type { OperationTab } from "./types";

interface AllOperationsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tab: OperationTab;
  onTabChange: (tab: OperationTab) => void;
  query: string;
  onQueryChange: (query: string) => void;
  category: string;
  onCategoryChange: (category: string) => void;
  categoryOptions: CategoryOption[];
  filtered: Transaction[];
  visible: Transaction[];
  page: number;
  pageCount: number;
  setPage: Dispatch<SetStateAction<number>>;
  pendingId: string | null;
  budgetId: string;
  onSettings: (operation: Transaction) => void;
  onDelete: (operation: Transaction) => void;
}

export function AllOperationsSheet({
  open,
  onOpenChange,
  tab,
  onTabChange,
  query,
  onQueryChange,
  category,
  onCategoryChange,
  categoryOptions,
  filtered,
  visible,
  page,
  pageCount,
  setPage,
  pendingId,
  budgetId,
  onSettings,
  onDelete,
}: AllOperationsSheetProps) {
  const t = useTranslations("Dashboard.operations");

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[90vh] max-h-[90vh] rounded-t-3xl p-0">
        <div className="flex h-full min-h-0 flex-col">
          <SheetHeader className="border-b border-border px-5 py-5 pr-12">
            <SheetTitle className="text-2xl font-bold">{t("allOperationsTitle")}</SheetTitle>
            <SheetDescription>{t("records", { count: filtered.length })}</SheetDescription>
          </SheetHeader>

          <div className="space-y-3 border-b border-border px-5 py-4">
            <div className="-mx-1 overflow-x-auto px-1">
              <Tabs value={tab} onValueChange={(value) => onTabChange(value as OperationTab)}>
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
                <Input value={query} onChange={(e) => onQueryChange(e.target.value)} placeholder={t("searchPlaceholder")} className="pl-9" />
              </div>
              <div className="sm:w-[240px]">
                <CategorySelect
                  value={category}
                  onChange={onCategoryChange}
                  options={categoryOptions}
                  placeholder={t("allCategories")}
                  ariaLabel={t("filterAria")}
                />
              </div>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-5">
            {visible.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">{t("emptyAll")}</div>
            ) : (
              <ul>
                {visible.map((operation, index) => (
                  <OperationRow
                    key={`${operation.type}-${operation.id}-${index}`}
                    operation={operation}
                    isLast={index === visible.length - 1}
                    isDeleting={pendingId === operation.id}
                    budgetId={budgetId}
                    onSettings={() => onSettings(operation)}
                    onDelete={() => onDelete(operation)}
                  />
                ))}
              </ul>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
            <p className="text-sm text-muted-foreground">{t("page", { page, total: pageCount })}</p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>
                <ChevronLeft className="h-4 w-4" />
                {t("prev")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount}>
                {t("next")}
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
