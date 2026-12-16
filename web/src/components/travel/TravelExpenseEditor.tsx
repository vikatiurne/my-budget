"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  addSharedExpense,
  addTravelExpense,
  deleteSharedExpense,
  deleteTravelExpense,
  updateTravelExpense,
} from "@/utils/api";
import { useTravelShareGuest } from "@/hooks/useTravelShareGuest";
import { CategoryTiles } from "@/components/travelCalculator/CategoryTiles";
import { ExpenseForm } from "@/components/travelCalculator/ExpenseForm";
import { ExpenseList } from "@/components/travelCalculator/ExpenseList";
import { FuelPanel } from "@/components/travelCalculator/FuelPanel";
import type { Currency, Rates } from "@/components/travelCalculator/currency";
import { toTravelExpense } from "@/components/travelCalculator/tripData";
import type { Expense } from "@/components/travelCalculator/types";
import { useExpenseEditor } from "@/components/travelCalculator/useExpenseEditor";

interface TravelExpenseEditorProps {
  expenses: Expense[];
  onAddExpense: (expense: Expense) => void;
  onUpdateExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
  mode: "create" | "edit";
  travelId?: string;
  shareToken?: string;
  readOnly?: boolean;
  days: number;
  displayCurrency: Currency;
  rates: Rates;
}

export function TravelExpenseEditor({
  expenses,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  mode,
  travelId,
  shareToken,
  readOnly = false,
  days,
  displayCurrency,
  rates,
}: TravelExpenseEditorProps) {
  const queryClient = useQueryClient();
  const { guestId: shareGuestId } = useTravelShareGuest(
    Boolean(shareToken)
  );

  const syncTravelQueries = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["travel", travelId] });
    void queryClient.invalidateQueries({ queryKey: ["travels"] });
    void queryClient.invalidateQueries({ queryKey: ["calculations"] });
  }, [queryClient, travelId]);

  const persistAdd = useCallback(
    async (expense: Expense) => {
      if (shareToken) {
        if (!shareGuestId) {
          throw new Error("Не вдалося ідентифікувати гостя");
        }
        const result = await addSharedExpense(shareToken, shareGuestId, {
          title: expense.title,
          category: expense.category,
          amount: expense.amount,
          quantity: expense.quantity,
          is_daily: expense.isDaily,
          days_count: expense.daysCount,
          currency: expense.currency,
          split_type: expense.splitType,
        });
        queryClient.setQueryData(
          ["shared-travel", shareToken, shareGuestId],
          result.travel
        );
        return;
      }
      if (!travelId || mode !== "edit") return;
      await addTravelExpense(travelId, toTravelExpense(expense));
      syncTravelQueries();
    },
    [mode, queryClient, shareGuestId, shareToken, syncTravelQueries, travelId]
  );

  const persistUpdate = useCallback(
    async (expense: Expense) => {
      if (shareToken) return;
      if (!travelId || mode !== "edit") return;
      await updateTravelExpense(
        travelId,
        expense.id,
        toTravelExpense(expense)
      );
      syncTravelQueries();
    },
    [mode, shareToken, syncTravelQueries, travelId]
  );

  const persistDelete = useCallback(
    async (id: string) => {
      if (shareToken) {
        if (!shareGuestId) {
          throw new Error("Не вдалося ідентифікувати гостя");
        }
        const travel = await deleteSharedExpense(
          shareToken,
          id,
          shareGuestId
        );
        queryClient.setQueryData(
          ["shared-travel", shareToken, shareGuestId],
          travel
        );
        return;
      }
      if (!travelId || mode !== "edit") return;
      await deleteTravelExpense(travelId, id);
      syncTravelQueries();
    },
    [mode, queryClient, shareGuestId, shareToken, syncTravelQueries, travelId]
  );

  const editor = useExpenseEditor({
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
    readOnly,
  });

  const canDeleteSharedExpense = useCallback(
    (expense: Expense) =>
      Boolean(
        shareToken &&
          expense.createdBy === "guest" &&
          expense.guestId === shareGuestId
      ),
    [shareGuestId, shareToken]
  );

  const expenseList = (
    <ExpenseList
      visibleExpenses={editor.visibleExpenses}
      onlySelected={editor.onlySelected}
      onOnlySelectedChange={editor.setOnlySelected}
      displayCurrency={displayCurrency}
      rates={rates}
      days={days}
      onEdit={editor.handleEdit}
      onDelete={editor.handleDelete}
      readOnly={readOnly}
      canEdit={shareToken ? () => false : undefined}
      canDelete={shareToken ? canDeleteSharedExpense : undefined}
    />
  );

  if (readOnly) return expenseList;

  return (
    <>
      <section className="mt-10">
        <CategoryTiles
          selectedCategory={editor.selectedCategory}
          onSelectCategory={editor.setSelectedCategory}
          categoryCounts={editor.categoryCounts}
          categoryTotalsUAH={editor.categoryTotalsUAH}
          displayCurrency={displayCurrency}
          rates={rates}
          onlySelected={editor.onlySelected}
          onOnlySelectedChange={editor.setOnlySelected}
        />

        {!(editor.selectedCategory === "transport" && editor.fuelOpen) && (
          <ExpenseForm
            selectedCategory={editor.selectedCategory}
            selectedTips={editor.selectedTips}
            formTitle={editor.formTitle}
            onFormTitleChange={editor.setFormTitle}
            formAmount={editor.formAmount}
            onFormAmountChange={editor.setFormAmount}
            formCurrency={editor.formCurrency}
            onFormCurrencyChange={editor.setFormCurrency}
            formSplitType={editor.formSplitType}
            onFormSplitTypeChange={editor.setFormSplitType}
            formQuantity={editor.formQuantity}
            onFormQuantityChange={editor.setFormQuantity}
            formIsDaily={editor.formIsDaily}
            onFormIsDailyChange={editor.setFormIsDaily}
            formDaysCount={editor.formDaysCount}
            onFormDaysCountChange={editor.setFormDaysCount}
            days={days}
            editingId={editor.editingId}
            onSubmit={editor.handleAddExpense}
            onReset={editor.resetForm}
            onOpenFuel={editor.handleOpenFuel}
          />
        )}

        {editor.selectedCategory === "transport" && editor.fuelOpen && (
          <FuelPanel
            fuelDistance={editor.fuelDistance}
            onFuelDistanceChange={editor.setFuelDistance}
            fuelMileage={editor.fuelMileage}
            onFuelMileageChange={editor.setFuelMileage}
            fuelPrice={editor.fuelPrice}
            onFuelPriceChange={editor.setFuelPrice}
            fuelRoundTrip={editor.fuelRoundTrip}
            onFuelRoundTripChange={editor.setFuelRoundTrip}
            fuel={editor.fuel}
            editingId={editor.editingId}
            onAdd={editor.handleAddFuelExpense}
            onClose={editor.handleCloseFuel}
          />
        )}
      </section>

      {expenseList}
    </>
  );
}
