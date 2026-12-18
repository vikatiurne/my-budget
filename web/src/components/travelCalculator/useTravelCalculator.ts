"use client";

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuthContext } from "@/hooks/useAuthContext";
import {
  fetchNbuRates,
  loadStoredRates,
  mergeRates,
  storeRates,
  type RateCurrency,
} from "@/components/calculator/rates";
import { saveTravel, createBudget, updateTravelCost } from "@/utils/api";
import { currentMonthYear } from "@/utils/currentMonthYear";
import { CATEGORIES, type CategoryKey } from "./categories";
import {
  CURRENCY_SYMBOLS,
  DEFAULT_RATES,
  convert,
  formatMoney,
  type Currency,
  type Rates,
} from "./currency";
import { EMPTY_CATEGORY_TOTALS, getExpenseTotal } from "./helpers";
import {
  BASE_AMOUNT_SCHEMA_VERSION,
  CALCULATOR_SCHEMA_VERSION,
  clearCalculatorSnapshot,
  hasMeaningfulDraft,
  loadCalculatorSnapshot,
  normalizeStoredExpenses,
  saveCalculatorSnapshot,
  type CalculatorSnapshot,
} from "./storage";
import { toCurrency, toExpense, toTravelExpense } from "./tripData";
import type { ActiveCategory, CalculatorMode, Expense } from "./types";
import type { ISaveTravelPayload, ITravelCalculation } from "@/types/types";
import type { Participant } from "@/modules/trip-budget/lib/participants";

interface UseTravelCalculatorOptions {
  mode?: CalculatorMode;
  initialData?: ITravelCalculation | null;
  tripId?: string;
  onSaved?: (trip: ITravelCalculation) => void;
  participants?: Participant[];
}

function clampCount(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(99, Math.max(1, Math.round(value)));
}

export function useTravelCalculator(options: UseTravelCalculatorOptions = {}) {
  const { mode = "create", initialData = null, tripId, onSaved, participants } = options;
  const isCreate = mode === "create";
  const t = useTranslations("TravelCalculator");
  const { isAuth, userId } = useAuthContext();
  const locale = useLocale();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [tripTitle, setTripTitle] = useState(initialData?.title ?? "");
  const [days, setDays] = useState(() => clampCount(initialData?.days, 5));
  const [travelers, setTravelers] = useState(() =>
    clampCount(initialData?.travelers, 2)
  );
  const [displayCurrency, setDisplayCurrency] = useState<Currency>(() =>
    toCurrency(initialData?.currency)
  );

  const [expenses, setExpenses] = useState<Expense[]>(() =>
    (initialData?.expenses ?? []).map(toExpense)
  );
  const [editorResetKey, setEditorResetKey] = useState(0);

  const [rates, setRates] = useState<Rates>(DEFAULT_RATES);
  const [authOpen, setAuthOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hydrated, setHydrated] = useState(!isCreate);
  const [pendingDraft, setPendingDraft] =
    useState<Partial<CalculatorSnapshot> | null>(null);

  const categoryTotalsUAH = useMemo(() => {
    const totals: Record<CategoryKey, number> = { ...EMPTY_CATEGORY_TOTALS };
    for (const expense of expenses) {
      totals[expense.category] += convert(
        getExpenseTotal(expense, days),
        expense.currency,
        "UAH",
        rates
      );
    }
    return totals;
  }, [expenses, days, rates]);

  const totalUAH = useMemo(
    () => Object.values(categoryTotalsUAH).reduce((sum, value) => sum + value, 0),
    [categoryTotalsUAH]
  );

  const splitTotalsUAH = useMemo(() => {
    let shared = 0;
    let individual = 0;
    for (const expense of expenses) {
      const valueUAH = convert(
        getExpenseTotal(expense, days),
        expense.currency,
        "UAH",
        rates
      );
      if (expense.splitType === "individual") {
        individual += valueUAH;
      } else {
        shared += valueUAH;
      }
    }
    return { shared, individual };
  }, [expenses, days, rates]);

  const total = convert(totalUAH, "UAH", displayCurrency, rates);
  const sharedTotal = convert(
    splitTotalsUAH.shared,
    "UAH",
    displayCurrency,
    rates
  );
  const individualTotal = convert(
    splitTotalsUAH.individual,
    "UAH",
    displayCurrency,
    rates
  );
  const perPersonUAH =
    travelers > 0
      ? splitTotalsUAH.shared / travelers + splitTotalsUAH.individual
      : 0;
  const perPerson = convert(perPersonUAH, "UAH", displayCurrency, rates);
  const perDay =
    days > 0 ? convert(totalUAH / days, "UAH", displayCurrency, rates) : 0;
  const perPersonPerDay =
    days > 0
      ? convert(perPersonUAH / days, "UAH", displayCurrency, rates)
      : 0;

  const activeCategories = useMemo<ActiveCategory[]>(
    () =>
      CATEGORIES.map((category) => {
        const amountUAH = categoryTotalsUAH[category.key];
        const share = totalUAH > 0 ? (amountUAH / totalUAH) * 100 : 0;
        return {
          ...category,
          amount: convert(amountUAH, "UAH", displayCurrency, rates),
          share,
        };
      })
        .filter((category) => category.amount > 0)
        .sort((a, b) => b.amount - a.amount),
    [categoryTotalsUAH, totalUAH, displayCurrency, rates]
  );

  const activeCount = activeCategories.length;

  function applySnapshot(snapshot: Partial<CalculatorSnapshot>) {
    if (typeof snapshot.tripTitle === "string") {
      setTripTitle(snapshot.tripTitle);
    }
    if (typeof snapshot.days === "number" && Number.isFinite(snapshot.days)) {
      setDays(Math.min(99, Math.max(1, Math.round(snapshot.days))));
    }
    if (
      typeof snapshot.travelers === "number" &&
      Number.isFinite(snapshot.travelers)
    ) {
      setTravelers(Math.min(99, Math.max(1, Math.round(snapshot.travelers))));
    }
    if (
      snapshot.displayCurrency &&
      snapshot.displayCurrency in CURRENCY_SYMBOLS
    ) {
      setDisplayCurrency(snapshot.displayCurrency);
    }
    if (Array.isArray(snapshot.expenses)) {
      const schemaVersion =
        typeof snapshot.schemaVersion === "number" ? snapshot.schemaVersion : 0;
      setExpenses(
        normalizeStoredExpenses(snapshot.expenses, {
          legacyTotals: schemaVersion < BASE_AMOUNT_SCHEMA_VERSION,
          legacyDays: typeof snapshot.days === "number" ? snapshot.days : 1,
          legacyDaysCount: schemaVersion < CALCULATOR_SCHEMA_VERSION,
        })
      );
    }
  }

  useEffect(() => {
    if (isCreate || mode === "edit" || !initialData) return;

    setTripTitle(initialData.title ?? "");
    setDays(clampCount(initialData.days, 5));
    setTravelers(clampCount(initialData.travelers, 2));
    setDisplayCurrency(toCurrency(initialData.currency));
    setExpenses((initialData.expenses ?? []).map(toExpense));
  }, [initialData, isCreate, mode]);

  useEffect(() => {
    if (!isCreate) return;
    const snapshot = loadCalculatorSnapshot();
    if (hasMeaningfulDraft(snapshot)) {
      setPendingDraft(snapshot);
      return;
    }
    clearCalculatorSnapshot();
    setHydrated(true);
  }, [isCreate]);

  function resumeDraft() {
    if (pendingDraft) {
      applySnapshot(pendingDraft);
    }
    setPendingDraft(null);
    setHydrated(true);
  }

  function discardDraft() {
    clearCalculatorSnapshot();
    setPendingDraft(null);
    setHydrated(true);
  }

  useEffect(() => {
    if (!hydrated) return;
    const maxDays = Math.max(1, days);
    setExpenses((prev) => {
      let changed = false;
      const next = prev.map((expense) => {
        const rawDaysCount =
          expense.isDaily
            ? 1
            : Number.isFinite(expense.daysCount) && expense.daysCount > 0
              ? Math.round(expense.daysCount)
              : 1;
        const clampedDaysCount = Math.min(rawDaysCount, maxDays);
        if (clampedDaysCount === expense.daysCount) return expense;
        changed = true;
        return { ...expense, daysCount: clampedDaysCount };
      });
      return changed ? next : prev;
    });
  }, [days, hydrated]);

  useEffect(() => {
    if (!isCreate || !hydrated) return;
    const snapshot: CalculatorSnapshot = {
      schemaVersion: CALCULATOR_SCHEMA_VERSION,
      tripTitle,
      days,
      travelers,
      displayCurrency,
      expenses,
    };
    if (hasMeaningfulDraft(snapshot)) {
      saveCalculatorSnapshot(snapshot);
    } else {
      clearCalculatorSnapshot();
    }
  }, [
    isCreate,
    hydrated,
    tripTitle,
    days,
    travelers,
    displayCurrency,
    expenses,
  ]);

  useEffect(() => {
    const stored = loadStoredRates();
    if (stored) {
      setRates(stored);
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const remote = await fetchNbuRates();
        if (cancelled) return;
        const next = mergeRates(remote);
        setRates(next);
        storeRates(next);
      } catch {
        // keep default rates when NBU is unavailable
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  function handleRateChange(currency: RateCurrency, value: number) {
    setRates((prev) => {
      const next: Rates = { ...prev, [currency]: value };
      storeRates(next);
      return next;
    });
  }

  function handleRatesLoaded(next: Rates) {
    setRates(next);
    storeRates(next);
  }

  function categoryLabel(key: CategoryKey) {
    return t(`categories.${key}`);
  }

  function addExpense(expense: Expense) {
    setExpenses((prev) => [...prev, expense]);
  }

  function updateExpense(expense: Expense) {
    setExpenses((prev) =>
      prev.map((item) => (item.id === expense.id ? expense : item))
    );
  }

  function deleteExpense(id: string) {
    setExpenses((prev) => prev.filter((expense) => expense.id !== id));
  }

  function handleClearAll() {
    setTripTitle("");
    setDays(5);
    setTravelers(2);
    setDisplayCurrency("UAH");
    setExpenses([]);
    setEditorResetKey((prev) => prev + 1);
    clearCalculatorSnapshot();
  }

  function buildReport() {
    const title = tripTitle.trim() || t("untitledTrip");
    const lines = [
      `${t("copyTrip")}: ${title}`,
      `${t("copyTotal")}: ${formatMoney(total, displayCurrency)}`,
      `${t("perPerson")}: ${formatMoney(perPerson, displayCurrency)}`,
      `${t("perDay")}: ${formatMoney(perDay, displayCurrency)}`,
      `${t("perPersonPerDay")}: ${formatMoney(perPersonPerDay, displayCurrency)}`,
      "",
      `${t("copyCategories")}:`,
      ...activeCategories.map(
        (category) =>
          `${categoryLabel(category.key)}: ${formatMoney(category.amount, displayCurrency)} (${Math.round(category.share)}%)`
      ),
      "",
      `${t("expensesTitle")}:`,
      ...expenses.map(
        (expense) =>
          `- ${expense.title} — ${formatMoney(
            getExpenseTotal(expense, days),
            expense.currency
          )} (${categoryLabel(expense.category)})`
      ),
    ];
    return lines.join("\n");
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(buildReport());
      toast.success(t("copyToast"));
    } catch {
      toast.error(t("copyError"));
    }
  }

  function buildPayload(): ISaveTravelPayload {
    return {
      title: tripTitle.trim() || t("untitledTrip"),
      travelers,
      days,
      currency: displayCurrency,
      participants,
      total_amount: Math.round(total),
      total: Math.round(totalUAH),
      personal_total: Math.round(perPersonUAH),
      expenses: expenses.map(toTravelExpense),
    };
  }

  async function handleSave() {
    if (mode === "view") return;

    if (!isAuth) {
      setAuthOpen(true);
      return;
    }

    if (mode === "edit") {
      if (!tripId) return;
      setIsSaving(true);
      try {
        const updated = await updateTravelCost(tripId, buildPayload());
        toast.success(t("updatedToast"));
        onSaved?.(updated);
      } catch {
        toast.error(t("updateError"));
      } finally {
        setIsSaving(false);
      }
      return;
    }

    const payload = buildPayload();
    setIsSaving(true);
    try {
      const savedTrips = await saveTravel(payload);

      queryClient.setQueryData(["calculations", userId], savedTrips);
      void queryClient.invalidateQueries({
        queryKey: ["calculations", userId],
      });

      try {
        await createBudget({
          name: payload.title,
          budget: payload.personal_total,
          date: currentMonthYear(),
          user_id: userId,
        });
        void queryClient.invalidateQueries({ queryKey: ["budgets"] });
        void queryClient.invalidateQueries({ queryKey: ["budget"] });
      } catch {
        // listing budget is best-effort; the trip itself is already saved
      }

      toast.success(t("savedToast"));
      handleClearAll();
      router.push(`/${locale}/travels`);
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsSaving(false);
    }
  }

  return {
    tripTitle,
    setTripTitle,
    days,
    setDays,
    travelers,
    setTravelers,
    displayCurrency,
    setDisplayCurrency,
    expenses,
    editorResetKey,
    addExpense,
    updateExpense,
    deleteExpense,
    rates,
    authOpen,
    setAuthOpen,
    isSaving,
    pendingDraft,
    resumeDraft,
    discardDraft,
    categoryTotalsUAH,
    totalUAH,
    total,
    sharedTotal,
    individualTotal,
    perPerson,
    perPersonUAH,
    perDay,
    perPersonPerDay,
    activeCategories,
    activeCount,
    handleClearAll,
    handleCopy,
    handleSave,
    buildPayload,
    handleRateChange,
    handleRatesLoaded,
  };
}
