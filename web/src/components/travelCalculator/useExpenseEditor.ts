"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { CategoryKey } from "./categories";
import { convert, type Currency, type Rates } from "./currency";
import {
  EMPTY_CATEGORY_TOTALS,
  createId,
  getExpenseTotal,
} from "./helpers";
import type { Expense, FuelComputation, SplitType } from "./types";

interface UseExpenseEditorOptions {
  expenses: Expense[];
  days: number;
  displayCurrency: Currency;
  rates: Rates;
  onAddExpense: (expense: Expense) => void;
  onUpdateExpense?: (expense: Expense) => void;
  onDeleteExpense?: (id: string) => void;
  persistAdd?: (expense: Expense) => Promise<void>;
  persistUpdate?: (expense: Expense) => Promise<void>;
  persistDelete?: (id: string) => Promise<void>;
  readOnly?: boolean;
}

export function useExpenseEditor({
  expenses,
  days,
  displayCurrency,
  rates,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  persistAdd,
  persistUpdate,
  persistDelete,
  readOnly = false,
}: UseExpenseEditorOptions) {
  const t = useTranslations("TravelCalculator");

  const [selectedCategory, setSelectedCategory] =
    useState<CategoryKey>("other");
  const [onlySelected, setOnlySelected] = useState(false);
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
  const [isPersisting, setIsPersisting] = useState(false);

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

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryKey, number> = { ...EMPTY_CATEGORY_TOTALS };
    for (const expense of expenses) {
      counts[expense.category] += 1;
    }
    return counts;
  }, [expenses]);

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

  const fuel = useMemo<FuelComputation>(() => {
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
    if (readOnly) return;
    resetForm();
    setFuelDistance("");
    setFuelOpen(true);
  }

  function handleCloseFuel() {
    setFuelOpen(false);
    resetForm();
  }

  async function handleAddFuelExpense() {
    if (readOnly) return;
    if (fuel.effectiveDistance <= 0 || fuel.cost <= 0) {
      toast.error(t("fuel.error"));
      return;
    }

    const existing = editingId
      ? expenses.find((expense) => expense.id === editingId)
      : undefined;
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
    const expense: Expense = existing
      ? { ...existing, ...payload }
      : { id: createId(), ...payload };

    setIsPersisting(true);
    try {
      if (existing) {
        if (persistUpdate) await persistUpdate(expense);
        onUpdateExpense?.(expense);
      } else {
        if (persistAdd) await persistAdd(expense);
        onAddExpense(expense);
      }
      setFuelDistance("");
      setFuelOpen(false);
      setEditingId(null);
      toast.success(existing ? t("fuel.updated") : t("fuel.added"));
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsPersisting(false);
    }
  }

  async function handleAddExpense() {
    if (readOnly) return;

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
      : Math.min(Math.max(1, Math.round(formDaysCount)), tripDays);
    const existing = editingId
      ? expenses.find((expense) => expense.id === editingId)
      : undefined;
    const values = {
      title: formTitle.trim(),
      amount: baseAmount,
      currency: formCurrency,
      category: selectedCategory,
      splitType: formSplitType,
      quantity,
      isDaily: formIsDaily,
      daysCount,
    };
    const expense: Expense = existing
      ? { ...existing, ...values }
      : { id: createId(), ...values };

    setIsPersisting(true);
    try {
      if (existing) {
        if (persistUpdate) await persistUpdate(expense);
        onUpdateExpense?.(expense);
      } else {
        if (persistAdd) await persistAdd(expense);
        onAddExpense(expense);
      }
      resetForm();
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsPersisting(false);
    }
  }

  function handleEdit(expense: Expense) {
    if (readOnly) return;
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

  async function handleDelete(id: string) {
    if (readOnly) return;
    setIsPersisting(true);
    try {
      if (persistDelete) await persistDelete(id);
      onDeleteExpense?.(id);
      if (editingId === id) {
        resetForm();
        setFuelOpen(false);
      }
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsPersisting(false);
    }
  }

  return {
    selectedCategory,
    setSelectedCategory,
    onlySelected,
    setOnlySelected,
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
    fuel,
    categoryCounts,
    categoryTotalsUAH,
    visibleExpenses,
    selectedTips,
    isPersisting,
    resetForm,
    handleOpenFuel,
    handleCloseFuel,
    handleAddFuelExpense,
    handleAddExpense,
    handleEdit,
    handleDelete,
  };
}
