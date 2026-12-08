"use client";

import { useTranslations } from "next-intl";
import { ChevronDown, Plus } from "lucide-react";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { CURRENCIES, CURRENCY_SYMBOLS, type Currency } from "./currency";
import type { CategoryKey } from "./categories";
import type { SplitType } from "./types";

interface ExpenseFormProps {
  selectedCategory: CategoryKey;
  selectedTips: string[];
  formTitle: string;
  onFormTitleChange: (value: string) => void;
  formAmount: string;
  onFormAmountChange: (value: string) => void;
  formCurrency: Currency;
  onFormCurrencyChange: (value: Currency) => void;
  formSplitType: SplitType;
  onFormSplitTypeChange: (value: SplitType) => void;
  editingId: string | null;
  onSubmit: () => void;
  onReset: () => void;
  onOpenFuel: () => void;
}

export function ExpenseForm({
  selectedCategory,
  selectedTips,
  formTitle,
  onFormTitleChange,
  formAmount,
  onFormAmountChange,
  formCurrency,
  onFormCurrencyChange,
  formSplitType,
  onFormSplitTypeChange,
  editingId,
  onSubmit,
  onReset,
  onOpenFuel,
}: ExpenseFormProps) {
  const t = useTranslations("TravelCalculator");

  return (
    <div className="mt-6 rounded-2xl border border-border bg-white p-5">
      <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
        <p className="font-semibold text-foreground">
          {t("addToCategory")}{" "}
          <span className="text-primary">
            {t(`categories.${selectedCategory}`)}
          </span>
        </p>
        <p className="text-xs text-muted-foreground">
          {t(`hints.${selectedCategory}`)}
        </p>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("quickTips")}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {selectedTips.map((tip, index) => (
            <button
              key={tip}
              type="button"
              onClick={() => {
                if (selectedCategory === "transport" && index === 1) {
                  onOpenFuel();
                  return;
                }
                onFormTitleChange(tip);
              }}
              className="inline-flex w-full items-center justify-center gap-1 rounded-full border border-border bg-muted/40 px-3 py-1.5 text-xs font-medium text-foreground transition hover:border-primary hover:bg-muted sm:w-auto"
            >
              <Plus className="h-3 w-3" />
              {tip}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Input
          value={formTitle}
          onChange={(event) => onFormTitleChange(event.target.value)}
          placeholder={t("expenseNamePlaceholder")}
          aria-label={t("expenseName")}
          className="sm:flex-1"
        />
        <div className="flex h-11 overflow-hidden rounded-xl border border-border bg-white sm:w-56">
          <input
            value={formAmount}
            onChange={(event) => onFormAmountChange(event.target.value)}
            inputMode="decimal"
            placeholder={t("amount")}
            aria-label={t("amount")}
            className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
          />
          <div className="relative flex items-center border-l border-border bg-muted/40">
            <select
              value={formCurrency}
              onChange={(event) =>
                onFormCurrencyChange(event.target.value as Currency)
              }
              aria-label={t("expenseCurrency")}
              className="h-full appearance-none bg-transparent pl-3 pr-7 text-sm font-semibold text-foreground outline-none"
            >
              {CURRENCIES.map((currency) => (
                <option key={currency} value={currency}>
                  {currency} {CURRENCY_SYMBOLS[currency]}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 text-muted-foreground" />
          </div>
        </div>
        <Tabs
          value={formSplitType}
          onValueChange={(value) => onFormSplitTypeChange(value as SplitType)}
          className="w-full sm:w-auto sm:shrink-0"
        >
          <TabsList
            className="flex! h-11 w-full flex-nowrap! items-stretch gap-0.5! rounded-xl bg-muted p-0.5 sm:w-auto"
            title={t("splitHint")}
          >
            <TabsTrigger
              value="shared"
              className="h-full flex-1 justify-center rounded-xl px-3! py-0! text-xs! sm:flex-none"
            >
              {t("splitShared")}
            </TabsTrigger>
            <TabsTrigger
              value="individual"
              className="h-full flex-1 justify-center rounded-xl px-3! py-0! text-xs! sm:flex-none"
            >
              {t("splitIndividual")}
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={onSubmit} className="w-full sm:w-auto">
          {editingId ? t("saveExpense") : t("addExpense")}
        </Button>
        {editingId && (
          <Button
            variant="outline"
            onClick={onReset}
            className="w-full sm:w-auto"
          >
            {t("cancelEdit")}
          </Button>
        )}
      </div>
    </div>
  );
}
