"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Badge } from "@/components/UI/badge";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { CURRENCIES, CURRENCY_SYMBOLS, type Currency } from "./currency";
import type { CategoryKey } from "./categories";
import type { SplitType } from "./types";
import { getEffectiveDaysCount } from "./helpers";
import { ExpenseSettingsModal } from "./ExpenseSettingsModal";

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
  formQuantity: number;
  onFormQuantityChange: (value: number) => void;
  formIsDaily: boolean;
  onFormIsDailyChange: (value: boolean) => void;
  formDaysCount: number;
  onFormDaysCountChange: (value: number) => void;
  days: number;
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
  formQuantity,
  onFormQuantityChange,
  formIsDaily,
  onFormIsDailyChange,
  formDaysCount,
  onFormDaysCountChange,
  days,
  editingId,
  onSubmit,
  onReset,
  onOpenFuel,
}: ExpenseFormProps) {
  const t = useTranslations("TravelCalculator");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const effectiveDaysCount = getEffectiveDaysCount(
    formIsDaily,
    formDaysCount,
    days
  );
  const showSettingsBadge =
    formQuantity > 1 || formIsDaily || effectiveDaysCount > 1;
  const settingsBadge =
    formQuantity > 1 && (formIsDaily || effectiveDaysCount > 1)
      ? t("qtyDaysBadge", {
          count: formQuantity,
          days: effectiveDaysCount,
        })
      : formQuantity > 1
        ? t("qtyBadge", { count: formQuantity })
        : t("daysBadge", { days: effectiveDaysCount });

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
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {selectedTips.map((tip, index) => (
            <span key={tip}>
              {index > 0 && (
                <span aria-hidden="true" className="px-1 text-muted-foreground/70">
                  ·
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (selectedCategory === "transport" && index === 1) {
                    onOpenFuel();
                    return;
                  }
                  onFormTitleChange(tip);
                }}
                className="text-left text-foreground underline-offset-2 transition hover:text-primary hover:underline"
              >
                {tip}
              </button>
            </span>
          ))}
        </p>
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
        <div className="flex gap-2 items-center justify-end">
          
          {showSettingsBadge && (
          <Badge className="h-11 rounded-xl bg-yellow-500 text-primary-foreground">
            {settingsBadge}
          </Badge>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={() => setSettingsOpen(true)}
          className="w-auto"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </Button>
        </div>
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

      <ExpenseSettingsModal
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        quantity={formQuantity}
        isDaily={formIsDaily}
        daysCount={formDaysCount}
        days={days}
        onApply={(quantity, isDaily, daysCount) => {
          onFormQuantityChange(quantity);
          onFormIsDailyChange(isDaily);
          onFormDaysCountChange(daysCount);
        }}
      />
    </div>
  );
}
