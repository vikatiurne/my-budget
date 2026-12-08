"use client";

import { AuthModal } from "@/components/auth/AuthModal";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { ActionsPanel } from "./ActionsPanel";
import { CategoryTiles } from "./CategoryTiles";
import { ExpenseForm } from "./ExpenseForm";
import { ExpenseList } from "./ExpenseList";
import { FuelPanel } from "./FuelPanel";
import { ParameterPanel } from "./ParameterPanel";
import { SummaryPanel } from "./SummaryPanel";
import { useTravelCalculator } from "./useTravelCalculator";

export default function TravelCalculator() {
  const calc = useTravelCalculator();
  const { ta } = useAppTranslation();

  return (
    <div className="mx-auto w-full max-w-[1200px] py-6">
      <ParameterPanel
        tripTitle={calc.tripTitle}
        onTripTitleChange={calc.setTripTitle}
        days={calc.days}
        onDaysChange={calc.setDays}
        travelers={calc.travelers}
        onTravelersChange={calc.setTravelers}
        displayCurrency={calc.displayCurrency}
        onDisplayCurrencyChange={calc.setDisplayCurrency}
        rates={calc.rates}
        onRateChange={calc.handleRateChange}
        onRatesLoaded={calc.handleRatesLoaded}
        onClearAll={calc.handleClearAll}
      />

      <section className="mt-10">
        <CategoryTiles
          selectedCategory={calc.selectedCategory}
          onSelectCategory={calc.setSelectedCategory}
          categoryCounts={calc.categoryCounts}
          categoryTotalsUAH={calc.categoryTotalsUAH}
          displayCurrency={calc.displayCurrency}
          rates={calc.rates}
          onlySelected={calc.onlySelected}
          onOnlySelectedChange={calc.setOnlySelected}
        />

        {!(calc.selectedCategory === "transport" && calc.fuelOpen) && (
          <ExpenseForm
            selectedCategory={calc.selectedCategory}
            selectedTips={calc.selectedTips}
            formTitle={calc.formTitle}
            onFormTitleChange={calc.setFormTitle}
            formAmount={calc.formAmount}
            onFormAmountChange={calc.setFormAmount}
            formCurrency={calc.formCurrency}
            onFormCurrencyChange={calc.setFormCurrency}
            formSplitType={calc.formSplitType}
            onFormSplitTypeChange={calc.setFormSplitType}
            formQuantity={calc.formQuantity}
            onFormQuantityChange={calc.setFormQuantity}
            formIsDaily={calc.formIsDaily}
            onFormIsDailyChange={calc.setFormIsDaily}
            formDaysCount={calc.formDaysCount}
            onFormDaysCountChange={calc.setFormDaysCount}
            days={calc.days}
            editingId={calc.editingId}
            onSubmit={calc.handleAddExpense}
            onReset={calc.resetForm}
            onOpenFuel={calc.handleOpenFuel}
          />
        )}

        {calc.selectedCategory === "transport" && calc.fuelOpen && (
          <FuelPanel
            fuelDistance={calc.fuelDistance}
            onFuelDistanceChange={calc.setFuelDistance}
            fuelMileage={calc.fuelMileage}
            onFuelMileageChange={calc.setFuelMileage}
            fuelPrice={calc.fuelPrice}
            onFuelPriceChange={calc.setFuelPrice}
            fuelRoundTrip={calc.fuelRoundTrip}
            onFuelRoundTripChange={calc.setFuelRoundTrip}
            fuel={calc.fuel}
            editingId={calc.editingId}
            onAdd={calc.handleAddFuelExpense}
            onClose={calc.handleCloseFuel}
          />
        )}
      </section>

      <ExpenseList
        visibleExpenses={calc.visibleExpenses}
        onlySelected={calc.onlySelected}
        onOnlySelectedChange={calc.setOnlySelected}
        displayCurrency={calc.displayCurrency}
        rates={calc.rates}
        days={calc.days}
        onEdit={calc.handleEdit}
        onDelete={calc.handleDelete}
      />

      <SummaryPanel
        tripTitle={calc.tripTitle}
        travelers={calc.travelers}
        days={calc.days}
        total={calc.total}
        sharedTotal={calc.sharedTotal}
        individualTotal={calc.individualTotal}
        perPerson={calc.perPerson}
        perDay={calc.perDay}
        perPersonPerDay={calc.perPersonPerDay}
        displayCurrency={calc.displayCurrency}
        activeCategories={calc.activeCategories}
        activeCount={calc.activeCount}
      />

      <ActionsPanel
        isSaving={calc.isSaving}
        onSave={calc.handleSave}
        onCopy={calc.handleCopy}
      />

      <AuthModal
        open={calc.authOpen}
        onOpenChange={calc.setAuthOpen}
        contextMessage={ta("saveTripAuthMessage")}
      />
    </div>
  );
}
