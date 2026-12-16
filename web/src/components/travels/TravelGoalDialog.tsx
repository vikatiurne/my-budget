"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/UI/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Label } from "@/components/UI/label";
import { Select } from "@/components/UI/select";
import { getMonthName } from "@/utils/date";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  getBudget,
  saveTravel,
  updateBudgetDetails,
  updateTravelCost,
  updateTravelMeta,
} from "@/utils/api";
import type { ICalculationInfo, ISaveTravelPayload } from "@/types/types";

interface TravelGoalDialogProps {
  trip: ICalculationInfo | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onSaved?: () => void;
  onCompleted?: () => void;
  draftPayload?: ISaveTravelPayload;
  wholeAmount?: number;
}

interface MonthOption {
  value: string;
  label: string;
}

function buildMonthOptions(locale: string): MonthOption[] {
  const now = new Date();
  const options: MonthOption[] = [];
  for (let i = 0; i < 12; i += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    options.push({
      value,
      label: `${getMonthName(date.getMonth(), locale)} ${date.getFullYear()}`,
    });
  }
  return options;
}

export function TravelGoalDialog({
  trip,
  open,
  onOpenChange,
  userId,
  onSaved,
  onCompleted,
  draftPayload,
  wholeAmount,
}: TravelGoalDialogProps) {
  const t = useTranslations("Travels.goal");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const monthOptions = useMemo(() => buildMonthOptions(locale), [locale]);
  const [month, setMonth] = useState(monthOptions[0]?.value ?? "");
  const [scope, setScope] = useState<"person" | "whole">("whole");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (trip?.planned_month) setMonth(trip.planned_month);
  }, [trip]);

  const [year, monthNumber] = month.split("-");
  const budgetQuery = useQuery({
    queryKey: ["travelGoalBudget", userId, year, monthNumber],
    queryFn: () => getBudget(userId, String(Number(monthNumber)), year),
    enabled: open && Boolean(userId) && Boolean(month),
    retry: false,
  });
  const existingBudget = budgetQuery.data?.[0] ?? null;

  if (!trip) return null;

  const perPerson = trip.personal_total ?? trip.total;
  const travelers = Math.max(1, trip.travelers ?? 1);
  const whole = Math.round(wholeAmount ?? perPerson * travelers);
  const amount = scope === "person" ? Math.round(perPerson) : whole;
  const selectedMonthLabel =
    monthOptions.find((option) => option.value === month)?.label ?? "";
  const hasBudget = Boolean(existingBudget);

  async function handleSubmit() {
    if (!trip || !userId || !month) return;
    setIsSaving(true);
    try {
      let tripId = trip._id;

      if (draftPayload) {
        if (tripId) {
          await updateTravelCost(tripId, draftPayload);
        } else {
          const saved = await saveTravel(draftPayload);
          const created = saved?.[0];
          if (!created?._id) throw new Error("Trip was not created");
          tripId = created._id;
        }
      }

      if (!tripId) throw new Error("Trip was not found");

      const budgets = await getBudget(
        userId,
        String(Number(monthNumber)),
        year
      );
      const budget = budgets?.[0] ?? null;

      if (budget?._id) {
        await updateBudgetDetails(budget._id, {
          travel_goal: Math.round((budget.travel_goal ?? 0) + amount),
        });
        await updateTravelMeta(tripId, {
          status: "planned",
          planned_month: month,
          pending_amount: 0,
          linked_budget_id: budget._id,
        });
        toast.success(t("linked", { amount: formatCurrency(amount) }));
      } else {
        await updateTravelMeta(tripId, {
          status: "planned",
          planned_month: month,
          pending_amount: amount,
          linked_budget_id: null,
        });
        toast.success(t("deferred", { amount: formatCurrency(amount) }));
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["calculations", userId] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["budgets"] }),
        queryClient.invalidateQueries({ queryKey: ["budgetById"] }),
        queryClient.invalidateQueries({ queryKey: ["travel", tripId] }),
        queryClient.invalidateQueries({ queryKey: ["travels"] }),
      ]);
      onSaved?.();
      onOpenChange(false);
      onCompleted?.();
    } catch {
      toast.error(t("error"));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-[520px]">
        <DialogHeader>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {trip.title}
          </p>
          <DialogTitle className="mt-1 text-xl">{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="goal-month" className="mb-1 block">
              {t("monthLabel")}
            </Label>
            <Select
              id="goal-month"
              value={month}
              onChange={(event) => setMonth(event.target.value)}
              className="h-10 py-2"
            >
              {monthOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-foreground">
              {t("scopeLabel")}
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setScope("person")}
                className={cn(
                  "rounded-xl border p-3 text-left transition",
                  scope === "person"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : "border-border hover:bg-muted"
                )}
              >
                <span className="block text-sm font-semibold text-foreground">
                  {t("perPerson")}
                </span>
                <span className="mt-1 block text-lg font-bold text-primary">
                  {formatCurrency(Math.round(perPerson))}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setScope("whole")}
                className={cn(
                  "rounded-xl border p-3 text-left transition",
                  scope === "whole"
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : "border-border hover:bg-muted"
                )}
              >
                <span className="block text-sm font-semibold text-foreground">
                  {t("whole")}
                </span>
                <span className="mt-1 block text-lg font-bold text-primary">
                  {formatCurrency(whole)}
                </span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#1F4D3F] p-4 text-white">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
              {t("summaryLabel")}
            </p>
            <p className="mt-1 text-2xl font-bold">{formatCurrency(amount)}</p>
            <p className="mt-1 text-xs text-white/70">
              {hasBudget
                ? t("willUpdate", { month: selectedMonthLabel })
                : t("willDefer")}
            </p>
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
              type="button"
              className="h-10 sm:flex-1"
              disabled={isSaving || budgetQuery.isPending}
              onClick={() => void handleSubmit()}
            >
              {isSaving
                ? t("saving")
                : hasBudget
                  ? t("submitExisting", { month: selectedMonthLabel })
                  : t("submitDeferred")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
