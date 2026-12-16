'use client';

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import type { Transaction } from "@/lib/types";
import { getMonthName } from "@/utils/date";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/categories";
import { Card, CardContent, CardHeader } from "@/components/UI/card";
import { Button } from "@/components/UI/button";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useDeleteIncome } from "@/lib/hooks/useIncomes";
import { useDeleteTransaction } from "@/lib/hooks/useBudgetData";
import { useTripsQuery } from "@/hooks/useTripsQuery";
import { updateExpenseTravel } from "@/utils/api";
import { AllOperationsSheet } from "./operations/AllOperationsSheet";
import { type CategoryOption } from "./operations/CategorySelect";
import { OperationRow } from "./operations/OperationRow";
import { OperationSettings } from "./operations/OperationSettings";
import { OperationsHeader } from "./operations/OperationsHeader";
import type { OperationTab } from "./operations/types";

interface OperationsListProps {
  operations: Transaction[];
  budgetId: string;
  month: string;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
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
  const [tab, setTab] = useState<OperationTab>("all");
  const [query, setQuery] = useState("");
  const [allOpen, setAllOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<OperationTab>("all");
  const [sheetQuery, setSheetQuery] = useState("");
  const [sheetCategory, setSheetCategory] = useState<string>("all");
  const [sheetPage, setSheetPage] = useState(1);
  const deleteExpense = useDeleteTransaction(budgetId);
  const deleteIncome = useDeleteIncome();
  const queryClient = useQueryClient();
  const [settingsOperation, setSettingsOperation] = useState<Transaction | null>(null);
  const [settingsTripId, setSettingsTripId] = useState("");
  const tripsQuery = useTripsQuery(Boolean(settingsOperation));
  const savedTrips = useMemo(() => tripsQuery.data ?? [], [tripsQuery.data]);
  const updateTravelMutation = useMutation({
    mutationFn: ({ id, travelId }: { id: string; travelId: string | null }) =>
      updateExpenseTravel(id, travelId),
    onSuccess: () => {
      toast.success(t("travelUpdated"));
      void queryClient.invalidateQueries({ queryKey: ["expense"] });
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["travelExpenses"] });
      setSettingsOperation(null);
    },
    onError: () => toast.error(t("travelUpdateError")),
  });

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

  function handleOpenSettings(operation: Transaction) {
    setSettingsOperation(operation);
    setSettingsTripId(operation.travelId ?? "");
  }

  function handleDeleteOperation(operation: Transaction) {
    if (operation.type === "income") {
      deleteIncome.mutate(operation.id);
      return;
    }
    deleteExpense.mutate(operation.id);
  }

  function handleSaveSettings() {
    if (!settingsOperation) return;
    updateTravelMutation.mutate({
      id: settingsOperation.id,
      travelId: settingsTripId || null,
    });
  }

  const emptyText =
    tab === "expense" ? t("emptyExpense") : tab === "income" ? t("emptyIncome") : t("emptyAll");

  return (
    <Card>
      <CardHeader className="gap-4 border-b border-border pb-5">
        <OperationsHeader
          monthLabel={monthLabel}
          filteredCount={filtered.length}
          tab={tab}
          onTabChange={setTab}
          query={query}
          onQueryChange={setQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={onCategoryChange}
          categoryOptions={categoryOptions}
        />
      </CardHeader>

      <CardContent className="sm:p-6! p-0!">
        {visible.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-muted-foreground">{emptyText}</div>
        ) : (
          <ul className="px-4 sm:px-6">
            {visible.map((operation, index) => (
              <OperationRow
                key={`${operation.type}-${operation.id}-${index}`}
                operation={operation}
                isLast={index === visible.length - 1}
                isDeleting={pendingId === operation.id}
                budgetId={budgetId}
                onSettings={() => handleOpenSettings(operation)}
                onDelete={() => handleDeleteOperation(operation)}
              />
            ))}
          </ul>
        )}
        {hasMore && (
          <div className="border-t border-border px-6 py-4">
            <Button variant="outline" className="w-full sm:w-auto" onClick={handleShowAll}>
              {t("showAll")}
            </Button>
          </div>
        )}
      </CardContent>

      <AllOperationsSheet
        open={allOpen}
        onOpenChange={setAllOpen}
        tab={sheetTab}
        onTabChange={setSheetTab}
        query={sheetQuery}
        onQueryChange={setSheetQuery}
        category={sheetCategory}
        onCategoryChange={setSheetCategory}
        categoryOptions={categoryOptions}
        filtered={sheetFiltered}
        visible={sheetVisible}
        page={safeSheetPage}
        pageCount={sheetPageCount}
        setPage={setSheetPage}
        pendingId={pendingId}
        budgetId={budgetId}
        onSettings={handleOpenSettings}
        onDelete={handleDeleteOperation}
      />

      <OperationSettings
        operation={settingsOperation}
        trips={savedTrips}
        tripId={settingsTripId}
        onTripIdChange={setSettingsTripId}
        isMobile={isMobile}
        isSaving={updateTravelMutation.isPending}
        onClose={() => setSettingsOperation(null)}
        onSave={handleSaveSettings}
      />
    </Card>
  );
}
