"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { toast } from "sonner";
import { Target, X } from "lucide-react";
import { Button } from "@/components/UI/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Input } from "@/components/UI/input";
import { Label } from "@/components/UI/label";
import { Select } from "@/components/UI/select";
import { Tooltip } from "@/components/UI/tooltip";
import { ObligatoryExpensesSelect } from "@/components/budget/ObligatoryExpensesSelect";
import { useAuthContext } from "@/hooks/useAuthContext";
import { usePreviousBudgetQuery } from "@/hooks/usePreviousBudgetQuery";
import {
  createBudget,
  updateBudgetDetails,
  updateTravelMeta,
} from "@/utils/api";
import { currentMonthYear } from "@/utils/currentMonthYear";
import {
  getDaysLeftInMonth,
  getMonthName,
  getPreviousMonthYear,
} from "@/utils/date";
import { formatCurrency } from "@/lib/format";
import type {
  IBudgetUpdate,
  ICalculationInfo,
  IObligatoryExpense,
} from "@/types/types";

export type BudgetPreset = "blank" | "rule" | "november";

interface CreateBudgetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preset: BudgetPreset;
  savedTrips: ICalculationInfo[];
  mode?: "create" | "edit";
  budgetData?: IBudgetUpdate | null;
}

interface BudgetFormValues {
  income: number;
  obligatory: IObligatoryExpense[];
  savings: number;
  travel: number;
}

const FALLBACK_RULE_INCOME = 65000;
const FALLBACK_NOVEMBER = {
  income: 65000,
  savings: 5000,
  travel: 13000,
};

function parseAmount(value: string): number {
  const parsed = Number.parseFloat(value.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function buildRuleValues(
  baseIncome: number,
  obligatoryName: string
): BudgetFormValues {
  const income = Math.round(baseIncome);
  return {
    income,
    obligatory: [
      { name: obligatoryName, amount: Math.round(income * 0.5) },
    ],
    savings: Math.round(income * 0.2),
    travel: Math.round(income * 0.3),
  };
}

function buildNovemberValues(
  previousBudget: IBudgetUpdate | null,
  fallbackObligatory: IObligatoryExpense[],
  legacyObligatoryName: string
): BudgetFormValues {
  if (!previousBudget) {
    return {
      income: FALLBACK_NOVEMBER.income,
      obligatory: fallbackObligatory,
      savings: FALLBACK_NOVEMBER.savings,
      travel: FALLBACK_NOVEMBER.travel,
    };
  }

  const previousIncome =
    previousBudget.income && previousBudget.income > 0
      ? previousBudget.income
      : previousBudget.monthly_income && previousBudget.monthly_income > 0
        ? previousBudget.monthly_income
        : previousBudget.budget && previousBudget.budget > 0
          ? previousBudget.budget
          : 0;
  const previousObligatory = previousBudget.obligatory_expenses?.length
    ? previousBudget.obligatory_expenses
    : previousBudget.fixed_expenses
      ? [{ name: legacyObligatoryName, amount: previousBudget.fixed_expenses }]
      : [];

  return {
    income: previousIncome || FALLBACK_NOVEMBER.income,
    obligatory: previousObligatory.length
      ? previousObligatory
      : fallbackObligatory,
    savings: previousBudget.savings_goal ?? 0,
    travel: previousBudget.travel_goal ?? 0,
  };
}

export function CreateBudgetModal({
  open,
  onOpenChange,
  preset,
  savedTrips,
  mode = "create",
  budgetData = null,
}: CreateBudgetModalProps) {
  const t = useTranslations("HomeEmpty");
  const tInspector = useTranslations("BudgetsPage.inspector");
  const locale = useLocale();
  const { userId } = useAuthContext();
  const queryClient = useQueryClient();
  const wasOpen = useRef(false);
  const isEdit = mode === "edit" && Boolean(budgetData);
  const previousBudgetQuery = usePreviousBudgetQuery(open);
  const previousBudget = previousBudgetQuery.data?.[0] ?? null;
  const isPreviousBudgetLoading = previousBudgetQuery.isFetching;

  const [income, setIncome] = useState("");
  const [obligatoryExpenses, setObligatoryExpenses] = useState<
    IObligatoryExpense[]
  >([]);
  const [savingsGoal, setSavingsGoal] = useState("");
  const [travelGoal, setTravelGoal] = useState("");
  const [selectedTrip, setSelectedTrip] = useState("");
  const [removedTripIds, setRemovedTripIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  const budgetMonth = budgetData?.date?.mounth ?? budgetData?.month?.split("-")[1] ?? currentMonthYear().mounth;
  const budgetYear = budgetData?.date?.year ?? budgetData?.month?.split("-")[0] ?? currentMonthYear().year;
  const current = isEdit ? { mounth: String(budgetMonth), year: String(budgetYear) } : currentMonthYear();
  const monthIndex = Number(current.mounth) - 1;
  const monthName = getMonthName(monthIndex, locale);
  const monthGenitive = getMonthName(monthIndex, locale, "genitive");
  const daysLeft = (() => {
    if (!isEdit) return getDaysLeftInMonth();
    const y = Number(current.year);
    const m = Number(current.mounth);
    const now = new Date();
    if (y === now.getFullYear() && m === now.getMonth() + 1) return getDaysLeftInMonth(now);
    return new Date(y, m, 0).getDate();
  })();
  const previousMonth = getPreviousMonthYear();
  const previousMonthName = getMonthName(
    Number(previousMonth.mounth) - 1,
    locale,
    "genitive"
  );
  const hasPreviousBudget = Boolean(previousBudget);
  const canApplyPreviousBudget =
    hasPreviousBudget && !isPreviousBudgetLoading;

  const incomeValue = parseAmount(income);
  const obligatoryTotal = obligatoryExpenses.reduce(
    (sum, item) => sum + item.amount,
    0
  );
  const savingsValue = parseAmount(savingsGoal);
  const travelValue = parseAmount(travelGoal);
  const freePool = incomeValue - obligatoryTotal - savingsValue - travelValue;
  const dailyLimit = daysLeft > 0 ? Math.floor(freePool / daysLeft) : 0;
  const canSave = incomeValue > 0 && (isEdit ? Boolean(budgetData?._id) : Boolean(userId)) && !isSaving;

  const applyValues = useCallback((values: BudgetFormValues) => {
    setIncome(values.income ? String(Math.round(values.income)) : "");
    setObligatoryExpenses(
      values.obligatory.map((item) => ({
        name: item.name,
        amount: Math.round(item.amount),
      }))
    );
    setSavingsGoal(values.savings ? String(Math.round(values.savings)) : "");
    setTravelGoal(values.travel ? String(Math.round(values.travel)) : "");
    setSelectedTrip("");
  }, []);

  const fallbackObligatory = useCallback<() => IObligatoryExpense[]>(
    () => [
      { name: t("categoryRent"), amount: 10000 },
      { name: t("categoryUtilities"), amount: 5000 },
      { name: t("categoryInternet"), amount: 500 },
      { name: t("categorySecurity"), amount: 800 },
    ],
    [t]
  );

  const clearFields = useCallback(() => {
    applyValues({ income: 0, obligatory: [], savings: 0, travel: 0 });
  }, [applyValues]);

  const applyNovember = useCallback(() => {
    if (!canApplyPreviousBudget) return;

    applyValues(
      buildNovemberValues(
        previousBudget,
        fallbackObligatory(),
        t("legacyObligatoryName")
      )
    );
  }, [
    applyValues,
    canApplyPreviousBudget,
    fallbackObligatory,
    previousBudget,
    t,
  ]);

  useEffect(() => {
    if (!open) {
      wasOpen.current = false;
      return;
    }

    if (wasOpen.current) return;
    if (!isEdit && preset === "november" && isPreviousBudgetLoading) return;

    wasOpen.current = true;
    setRemovedTripIds([]);

    if (isEdit && budgetData) {
      const incomeVal =
        budgetData.income && budgetData.income > 0
          ? budgetData.income
          : budgetData.monthly_income ?? 0;
      applyValues({
        income: incomeVal,
        obligatory: budgetData.obligatory_expenses?.length
          ? budgetData.obligatory_expenses
          : budgetData.fixed_expenses
            ? [{ name: t("legacyObligatoryName"), amount: budgetData.fixed_expenses }]
            : [],
        savings: budgetData.savings_goal ?? 0,
        travel: budgetData.travel_goal ?? 0,
      });
      return;
    }

    if (preset === "rule") {
      applyValues(
        buildRuleValues(FALLBACK_RULE_INCOME, t("ruleObligatoryName"))
      );
      return;
    }

    if (preset === "november") {
      applyValues(
        canApplyPreviousBudget
          ? buildNovemberValues(
              previousBudget,
              fallbackObligatory(),
              t("legacyObligatoryName")
            )
          : { income: 0, obligatory: [], savings: 0, travel: 0 }
      );
      return;
    }

    applyValues({ income: 0, obligatory: [], savings: 0, travel: 0 });
  }, [
    open,
    preset,
    previousBudget,
    isPreviousBudgetLoading,
    canApplyPreviousBudget,
    applyValues,
    fallbackObligatory,
    t,
    isEdit,
    budgetData,
  ]);

  function handleTripSelect(value: string) {
    setSelectedTrip(value);
    if (value === "") return;

    const trip = savedTrips[Number(value)];
    if (trip) {
      setTravelGoal(String(Math.round(trip.total)));
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSave) return;

    const payload = {
      name: `monthly budget:${current.mounth}_${current.year}`,
      budget: Math.round(freePool),
      month: `${current.year}-${current.mounth.padStart(2, "0")}`,
      income: Math.round(incomeValue),
      monthly_income: Math.round(incomeValue),
      obligatory_expenses: obligatoryExpenses.map((item) => ({
        name: item.name,
        amount: Math.round(item.amount),
      })),
      fixed_expenses: Math.round(obligatoryTotal),
      savings_goal: Math.round(savingsValue),
      travel_goal: Math.round(travelValue),
      free_pool: Math.round(freePool),
      daily_limit: dailyLimit,
      date: current,
      user_id: userId,
    };

    setIsSaving(true);
    try {
      if (isEdit && budgetData?._id) {
        await updateBudgetDetails(budgetData._id, payload);
        const revertIds =
          travelValue === 0
            ? linkedTrips.map((trip) => trip._id)
            : removedTripIds;
        if (revertIds.length > 0) {
          await Promise.all(
            revertIds.map((id) =>
              updateTravelMeta(id, {
                status: "dream",
                planned_month: null,
                pending_amount: null,
                linked_budget_id: null,
              })
            )
          );
        }
        toast.success(tInspector("saved"));
      } else {
        await createBudget(payload);
        toast.success(t("success"));
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["budgets"] }),
        queryClient.invalidateQueries({ queryKey: ["budgetById"] }),
        queryClient.invalidateQueries({ queryKey: ["savings"] }),
        queryClient.invalidateQueries({
          queryKey: ["calculations", userId],
        }),
        queryClient.invalidateQueries({ queryKey: ["travels"] }),
        queryClient.invalidateQueries({ queryKey: ["travel"] }),
      ]);
      onOpenChange(false);
    } catch (error) {
      const message =
        error instanceof AxiosError &&
        typeof error.response?.data?.message === "string"
          ? error.response.data.message
          : isEdit
            ? tInspector("saveError")
            : t("error");
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }

  const budgetMonthKey = `${current.year}-${current.mounth.padStart(2, "0")}`;
  const plannedForMonth = savedTrips.filter(
    (trip) =>
      trip.status === "planned" && trip.planned_month === budgetMonthKey
  );
  const plannedPendingTotal = plannedForMonth.reduce(
    (sum, trip) => sum + (trip.pending_amount ?? trip.total),
    0
  );

  const linkedTrips =
    isEdit && budgetData?._id
      ? savedTrips.filter(
          (trip) =>
            trip.status === "planned" &&
            trip.linked_budget_id &&
            String(trip.linked_budget_id) === String(budgetData._id)
        )
      : [];
  const visibleLinkedTrips = linkedTrips.filter(
    (trip) => !removedTripIds.includes(trip._id)
  );
  const linkedTripAmount = (trip: ICalculationInfo) => {
    if (trip.pending_amount && trip.pending_amount > 0) {
      return Math.round(trip.pending_amount);
    }
    return Math.round(
      (trip.personal_total ?? trip.total) * Math.max(1, trip.travelers ?? 1)
    );
  };

  function handleRemoveLinkedTrip(trip: ICalculationInfo) {
    setRemovedTripIds((prev) =>
      prev.includes(trip._id) ? prev : [...prev, trip._id]
    );
    setTravelGoal((prev) => {
      const next = Math.max(0, parseAmount(prev) - linkedTripAmount(trip));
      return next > 0 ? String(Math.round(next)) : "";
    });
  }

  function handleApplyPlannedTrips() {
    if (plannedPendingTotal <= 0) return;
    setTravelGoal(String(Math.round(travelValue + plannedPendingTotal)));
  }

  const previousMonthButton = (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="w-full disabled:cursor-not-allowed"
      disabled={!canApplyPreviousBudget}
      onClick={applyNovember}
    >
      {t("fillPreviousMonth", { month: previousMonthName })}
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-5 sm:max-w-[600px]">
        <DialogHeader className="mb-3 shrink-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("modalEyebrow", {
              month: monthName,
              year: current.year,
              count: daysLeft,
            })}
          </p>
          <DialogTitle className="mt-1 text-xl">
            {isEdit ? tInspector("editTitle") : t("modalTitle", { month: monthName, year: current.year })}
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs">
            {isEdit ? tInspector("editDescription") : t("modalDescription")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 overflow-y-auto pr-1">
          {!isEdit && (
            <div className="mb-3 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={clearFields}
              >
                {t("clearFields")}
              </Button>
              {!hasPreviousBudget && !isPreviousBudgetLoading ? (
                <Tooltip
                  content={t("noPreviousMonthBudget")}
                  align="end"
                  wrapperClassName="cursor-not-allowed"
                >
                  {previousMonthButton}
                </Tooltip>
              ) : (
                previousMonthButton
              )}
            </div>
          )}

          {!isEdit && plannedForMonth.length > 0 && (
            <div className="mb-3 rounded-xl border border-[#f0c9a8] bg-[#FDEEE6] p-3">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#b4552a]">
                  <Target className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#7a3b1c]">
                    {t("plannedTripsBanner", {
                      count: plannedForMonth.length,
                      month: monthName,
                    })}
                  </p>
                  <p className="mt-0.5 text-xs text-[#9a5a38]">
                    {t("plannedTripsHint", {
                      amount: formatCurrency(plannedPendingTotal),
                    })}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {plannedForMonth.slice(0, 3).map((trip) => (
                      <span
                        key={trip._id}
                        className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-medium text-[#7a3b1c]"
                      >
                        {trip.title} ·{" "}
                        {formatCurrency(trip.pending_amount ?? trip.total)}
                      </span>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2 h-8"
                    onClick={handleApplyPlannedTrips}
                  >
                    {t("addPlannedToGoal")}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {isEdit && visibleLinkedTrips.length > 0 && (
            <div className="mb-3 rounded-xl border border-border bg-muted/40 p-3">
              <p className="text-sm font-semibold text-foreground">
                {t("linkedTripsTitle")}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("linkedTripsHint")}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {visibleLinkedTrips.map((trip) => (
                  <span
                    key={trip._id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-foreground"
                  >
                    {trip.title} · {formatCurrency(linkedTripAmount(trip))}
                    <button
                      type="button"
                      aria-label={t("removeLinkedTrip", { title: trip.title })}
                      onClick={() => handleRemoveLinkedTrip(trip)}
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label htmlFor="budget-income" className="mb-1 block">
                {t("incomeLabel")}
              </Label>
              <Input
                id="budget-income"
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={income}
                onChange={(event) => setIncome(event.target.value)}
                placeholder={t("incomePlaceholder")}
                className="h-9 py-2"
              />
            </div>

            <ObligatoryExpensesSelect
              value={obligatoryExpenses}
              onChange={setObligatoryExpenses}
            />

            <div>
              <Label htmlFor="budget-savings" className="mb-1 block">
                {t("savingsLabel")}
              </Label>
              <Input
                id="budget-savings"
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={savingsGoal}
                onChange={(event) => setSavingsGoal(event.target.value)}
                placeholder={t("savingsPlaceholder")}
                className="h-9 py-2"
              />
              <p className="mt-1 text-xs leading-5 text-muted-foreground">
                {t("savingsHint")}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="budget-goal" className="mb-1 block">
                  {t("goalLabel")}
                </Label>
                <Input
                  id="budget-goal"
                  type="number"
                  min="0"
                  step="1"
                  inputMode="decimal"
                  value={travelGoal}
                  onChange={(event) => setTravelGoal(event.target.value)}
                  placeholder={t("goalPlaceholder")}
                  className="h-9 py-2"
                />
              </div>

              <div>
                <Label htmlFor="budget-trip" className="mb-1 block">
                  {t("savedTripLabel")}
                </Label>
                <Select
                  id="budget-trip"
                  value={selectedTrip}
                  onChange={(event) => handleTripSelect(event.target.value)}
                  disabled={savedTrips.length === 0}
                  className="h-9 py-2"
                >
                  <option value="">
                    {savedTrips.length > 0
                      ? t("selectTripPlaceholder")
                      : t("noSavedTrips")}
                  </option>
                  {savedTrips.map((trip, index) => (
                    <option key={`${trip.title}-${index}`} value={index}>
                      {trip.title} · {formatCurrency(trip.total)}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="rounded-xl bg-green-50 p-3">
              <dl className="grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("totalsIncome")}
                  </dt>
                  <dd className="font-semibold text-foreground">
                    {formatCurrency(incomeValue)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("totalsObligatory")}
                  </dt>
                  <dd className="font-semibold text-foreground">
                    -{formatCurrency(obligatoryTotal)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("totalsSavings")}
                  </dt>
                  <dd className="font-semibold text-foreground">
                    -{formatCurrency(savingsValue)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">
                    {t("totalsTravel")}
                  </dt>
                  <dd className="font-semibold text-foreground">
                    -{formatCurrency(travelValue)}
                  </dd>
                </div>
              </dl>

              <div className="mt-2 grid grid-cols-2 gap-3 border-t border-primary/20 pt-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("totalsFreePool")}
                  </p>
                  <p className="mt-0.5 text-lg font-bold leading-tight text-foreground">
                    {formatCurrency(freePool)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("totalsDailyLimit")}
                  </p>
                  <p className="mt-0.5 text-lg font-bold leading-tight text-primary">
                    {formatCurrency(dailyLimit)}{" "}
                    <span className="text-xs font-medium text-muted-foreground">
                      {t("perDay")}
                    </span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {t("calcForDays", {
                      count: daysLeft,
                      month: monthGenitive,
                    })}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="h-10 sm:w-auto"
                onClick={() => onOpenChange(false)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="submit"
                disabled={!canSave}
                className="h-10 sm:flex-1"
              >
                {isSaving ? t("saving") : isEdit ? tInspector("saveChanges") : t("save")}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
