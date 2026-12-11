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
import { CATEGORIES, CATEGORY_MAP, type CategoryKey } from "./categories";
import {
  CURRENCY_SYMBOLS,
  DEFAULT_RATES,
  convert,
  formatMoney,
  type Currency,
  type Rates,
} from "./currency";
import { EMPTY_CATEGORY_TOTALS, createId, getExpenseTotal } from "./helpers";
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
import type {
  ActiveCategory,
  CalculatorMode,
  Expense,
  SplitType,
} from "./types";
import type { ISaveTravelPayload, ITravelCalculation } from "@/types/types";

interface UseTravelCalculatorOptions {
  mode?: CalculatorMode;
  initialData?: ITravelCalculation | null;
  tripId?: string;
  onSaved?: (trip: ITravelCalculation) => void;
}

function clampCount(value: number | undefined, fallback: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(99, Math.max(1, Math.round(value)));
}

export function useTravelCalculator(options: UseTravelCalculatorOptions = {}) {
  const { mode = "create", initialData = null, tripId, onSaved } = options;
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

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryKey>("other");
  const [onlySelected, setOnlySelected] = useState(false);

  const [expenses, setExpenses] = useState<Expense[]>(() =>
    (initialData?.expenses ?? []).map(toExpense)
  );
  const [formTitle, setFormTitle] = useState("");
  const [formAmount, setFormAmount] = useState("");
  const [formCurrency, setFormCurrency] = useState<Currency>(
    () => displayCurrency
  );
  const [formSplitType, setFormSplitType] = useState<SplitType>("shared");
  const [formQuantity, setFormQuantity] = useState(1);
  const [formIsDaily, setFormIsDaily] = useState(false);
  const [formDaysCount, setFormDaysCount] = useState(1);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [fuelDistance, setFuelDistance] = useState("");
  const [fuelMileage, setFuelMileage] = useState("7");
  const [fuelPrice, setFuelPrice] = useState("55");
  const [fuelRoundTrip, setFuelRoundTrip] = useState(false);
  const [fuelOpen, setFuelOpen] = useState(false);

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

  const fuel = useMemo(() => {
    const distance = Number.parseFloat(fuelDistance.replace(",", "."));
    const mileage = Number.parseFloat(fuelMileage.replace(",", "."));
    const price = Number.parseFloat(fuelPrice.replace(",", "."));
    const oneWay = Number.isFinite(distance) && distance > 0 ? distance : 0;
    const mileageValue = Number.isFinite(mileage) && mileage > 0 ? mileage : 0;
    const priceValue = Number.isFinite(price) && price > 0 ? price : 0;
    const effectiveDistance = fuelRoundTrip ? oneWay * 2 : oneWay;
    const liters = (effectiveDistance / 100) * mileageValue;
    const cost = liters * priceValue;
    return {
      oneWay,
      mileage: mileageValue,
      price: priceValue,
      effectiveDistance,
      liters,
      cost,
    };
  }, [fuelDistance, fuelMileage, fuelPrice, fuelRoundTrip]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryKey, number> = { ...EMPTY_CATEGORY_TOTALS };
    for (const expense of expenses) {
      counts[expense.category] += 1;
    }
    return counts;
  }, [expenses]);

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

  const visibleExpenses = useMemo(() => {
    const list = onlySelected
      ? expenses.filter((expense) => expense.category === selectedCategory)
      : expenses;
    return [...list].reverse();
  }, [expenses, onlySelected, selectedCategory]);

  const selectedTips = useMemo(() => {
    if (!selectedCategory) return [] as string[];
    const raw = t.raw(`tips.${selectedCategory}`);
    return Array.isArray(raw) ? (raw as string[]) : [];
  }, [selectedCategory, t]);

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
    if (
      snapshot.selectedCategory &&
      snapshot.selectedCategory in CATEGORY_MAP
    ) {
      setSelectedCategory(snapshot.selectedCategory);
    }
    if (typeof snapshot.onlySelected === "boolean") {
      setOnlySelected(snapshot.onlySelected);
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
    if (typeof snapshot.fuelDistance === "string") {
      setFuelDistance(snapshot.fuelDistance);
    }
    if (typeof snapshot.fuelMileage === "string") {
      setFuelMileage(snapshot.fuelMileage);
    }
    if (typeof snapshot.fuelPrice === "string") {
      setFuelPrice(snapshot.fuelPrice);
    }
    if (typeof snapshot.fuelRoundTrip === "boolean") {
      setFuelRoundTrip(snapshot.fuelRoundTrip);
    }
    if (typeof snapshot.formTitle === "string") {
      setFormTitle(snapshot.formTitle);
    }
    if (typeof snapshot.formAmount === "string") {
      setFormAmount(snapshot.formAmount);
    }
    if (
      snapshot.formCurrency &&
      snapshot.formCurrency in CURRENCY_SYMBOLS
    ) {
      setFormCurrency(snapshot.formCurrency);
    }
  }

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
      selectedCategory,
      onlySelected,
      expenses,
      fuelDistance,
      fuelMileage,
      fuelPrice,
      fuelRoundTrip,
      formTitle,
      formAmount,
      formCurrency,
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
    selectedCategory,
    onlySelected,
    expenses,
    fuelDistance,
    fuelMileage,
    fuelPrice,
    fuelRoundTrip,
    formTitle,
    formAmount,
    formCurrency,
  ]);

  useEffect(() => {
    if (!formAmount.trim()) {
      setFormCurrency(displayCurrency);
    }
  }, [displayCurrency, formAmount]);

  useEffect(() => {
    if (selectedCategory !== "transport" && fuelOpen) {
      setFuelOpen(false);
      setEditingId(null);
      setFormTitle("");
      setFormAmount("");
    }
  }, [selectedCategory, fuelOpen]);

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

  function resetForm() {
    setFormTitle("");
    setFormAmount("");
    setFormCurrency(displayCurrency);
    setFormSplitType("shared");
    setFormQuantity(1);
    setFormIsDaily(false);
    setFormDaysCount(1);
    setEditingId(null);
  }

  function handleOpenFuel() {
    resetForm();
    setFuelDistance("");
    setFuelOpen(true);
  }

  function handleCloseFuel() {
    setFuelOpen(false);
    resetForm();
  }

  function handleClearAll() {
    setTripTitle("");
    setDays(5);
    setTravelers(2);
    setDisplayCurrency("UAH");
    setSelectedCategory("other");
    setOnlySelected(false);
    setExpenses([]);
    resetForm();
    setFuelOpen(false);
    setFuelDistance("");
    setFuelMileage("7");
    setFuelPrice("55");
    setFuelRoundTrip(false);
    clearCalculatorSnapshot();
  }

  function handleAddFuelExpense() {
    if (fuel.effectiveDistance <= 0 || fuel.cost <= 0) {
      toast.error(t("fuel.error"));
      return;
    }
    const payload = {
      title: t("fuel.titlePattern", {
        distance: Math.round(fuel.effectiveDistance),
      }),
      category: "transport" as CategoryKey,
      amount: Number(fuel.cost.toFixed(2)),
      currency: "UAH" as Currency,
      splitType: "shared" as SplitType,
      quantity: 1,
      isDaily: false,
      daysCount: 1,
      fuel: {
        distance: fuel.oneWay,
        mileage: fuel.mileage,
        price: fuel.price,
        roundTrip: fuelRoundTrip,
      },
    };
    const wasEditing = Boolean(editingId);
    setExpenses((prev) =>
      wasEditing
        ? prev.map((expense) =>
            expense.id === editingId ? { ...expense, ...payload } : expense
          )
        : [...prev, { id: createId(), ...payload }]
    );
    setFuelDistance("");
    setFuelOpen(false);
    setEditingId(null);
    toast.success(wasEditing ? t("fuel.updated") : t("fuel.added"));
  }

  function handleAddExpense() {
    const amount = Number.parseFloat(formAmount.replace(",", "."));
    if (!formTitle.trim() || !Number.isFinite(amount) || amount <= 0) {
      toast.error(t("formError"));
      return;
    }

    const quantity = Math.max(1, Math.round(formQuantity));
    const baseAmount = Number(amount.toFixed(2));
    const tripDays = Math.max(1, days);
    const daysCount = formIsDaily
      ? 1
      : Math.min(
          Math.max(1, Math.round(formDaysCount)),
          tripDays
        );

    if (editingId) {
      setExpenses((prev) =>
        prev.map((expense) =>
          expense.id === editingId
            ? {
                ...expense,
                title: formTitle.trim(),
                amount: baseAmount,
                currency: formCurrency,
                category: selectedCategory,
                splitType: formSplitType,
                quantity,
                isDaily: formIsDaily,
                daysCount,
              }
            : expense
        )
      );
    } else {
      setExpenses((prev) => [
        ...prev,
        {
          id: createId(),
          title: formTitle.trim(),
          category: selectedCategory,
          amount: baseAmount,
          currency: formCurrency,
          splitType: formSplitType,
          quantity,
          isDaily: formIsDaily,
          daysCount,
        },
      ]);
    }
    resetForm();
  }

  function handleEdit(expense: Expense) {
    setSelectedCategory(expense.category);

    const isFuel =
      expense.category === "transport" &&
      (Boolean(expense.fuel) ||
        expense.title.startsWith("Пальне (") ||
        expense.title.startsWith("Fuel ("));

    if (isFuel) {
      setEditingId(expense.id);
      if (expense.fuel) {
        setFuelDistance(String(expense.fuel.distance));
        setFuelMileage(String(expense.fuel.mileage));
        setFuelPrice(String(expense.fuel.price));
        setFuelRoundTrip(expense.fuel.roundTrip);
      } else {
        const match = expense.title.match(/\(([\d.,\s]+)\s*(?:км|km)\)/);
        const parsed = match
          ? Number.parseFloat(match[1].replace(/[,\s]/g, ""))
          : 0;
        setFuelDistance(parsed > 0 ? String(parsed) : "");
        setFuelRoundTrip(false);
      }
      setFuelOpen(true);
      return;
    }

    setEditingId(expense.id);
    setFuelOpen(false);
    setFormTitle(expense.title);
    setFormAmount(String(expense.amount));
    setFormCurrency(expense.currency);
    setFormSplitType(expense.splitType ?? "shared");
    setFormQuantity(expense.quantity ?? 1);
    setFormIsDaily(Boolean(expense.isDaily));
    setFormDaysCount(
      expense.isDaily
        ? 1
        : Math.min(
            Math.max(1, Math.round(expense.daysCount ?? 1)),
            Math.max(1, days)
          )
    );
  }

  function handleDelete(id: string) {
    setExpenses((prev) => prev.filter((expense) => expense.id !== id));
    if (editingId === id) {
      resetForm();
      setFuelOpen(false);
    }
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
    selectedCategory,
    setSelectedCategory,
    onlySelected,
    setOnlySelected,
    expenses,
    formTitle,
    setFormTitle,
    formAmount,
    setFormAmount,
    formCurrency,
    setFormCurrency,
    formSplitType,
    setFormSplitType,
    formQuantity,
    setFormQuantity,
    formIsDaily,
    setFormIsDaily,
    formDaysCount,
    setFormDaysCount,
    editingId,
    fuelDistance,
    setFuelDistance,
    fuelMileage,
    setFuelMileage,
    fuelPrice,
    setFuelPrice,
    fuelRoundTrip,
    setFuelRoundTrip,
    fuelOpen,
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
    fuel,
    categoryCounts,
    activeCategories,
    activeCount,
    visibleExpenses,
    selectedTips,
    resetForm,
    handleOpenFuel,
    handleCloseFuel,
    handleClearAll,
    handleAddFuelExpense,
    handleAddExpense,
    handleEdit,
    handleDelete,
    handleCopy,
    handleSave,
    buildPayload,
    handleRateChange,
    handleRatesLoaded,
  };
}
