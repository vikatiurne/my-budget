"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Button } from "@/components/UI/button";
import { Checkbox } from "@/components/UI/checkbox";
import { Input } from "@/components/UI/input";
import { Label } from "@/components/UI/label";
import { Select } from "@/components/UI/select";
import type { SplitType } from "./types";

interface ExpenseSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quantity: number;
  isDaily: boolean;
  daysCount: number;
  splitType: SplitType;
  days: number;
  onApply: (quantity: number, isDaily: boolean, daysCount: number) => void;
}

export function ExpenseSettingsModal({
  open,
  onOpenChange,
  quantity,
  isDaily,
  daysCount,
  splitType,
  days,
  onApply,
}: ExpenseSettingsModalProps) {
  const t = useTranslations("TravelCalculator");
  const maxDays = Math.max(1, days);
  const clampedDaysCount = Math.min(
    Math.max(1, Math.round(daysCount)),
    maxDays
  );
  const [draftQuantity, setDraftQuantity] = useState(String(quantity));
  const [draftIsDaily, setDraftIsDaily] = useState(isDaily);
  const [draftDaysCount, setDraftDaysCount] = useState(
    isDaily ? "" : String(clampedDaysCount)
  );

  useEffect(() => {
    if (!open) return;
    setDraftQuantity(String(quantity));
    setDraftIsDaily(isDaily);
    setDraftDaysCount(isDaily ? "" : String(clampedDaysCount));
  }, [open, quantity, isDaily, clampedDaysCount]);

  const handleApply = () => {
    const parsed = Number.parseInt(draftQuantity, 10);
    const nextQuantity = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    const parsedDays = Number.parseInt(draftDaysCount, 10);
    const nextDaysCount = draftIsDaily
      ? 1
      : Math.min(
          Math.max(1, Number.isFinite(parsedDays) ? parsedDays : 1),
          maxDays
        );
    onApply(nextQuantity, draftIsDaily, nextDaysCount);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("expenseSettingsTitle")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex gap-2 items-center">

          <div className="space-y-2">
            <Label htmlFor="expense-quantity">{t("quantity")}</Label>
            <Input
              id="expense-quantity"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={draftQuantity}
              onChange={(event) => setDraftQuantity(event.target.value)}
            />
          </div>
            {!draftIsDaily && (
              <div className="animate-expense-days-in">
                <Label htmlFor="expense-days-count">
                   {t("daysCountHint", { days: maxDays })}
                </Label>
                <Input
                  id="expense-days-count"
                  type="number"
                  min="1"
                  max={maxDays}
                  step="1"
                  inputMode="numeric"
                  value={draftDaysCount}
                  onChange={(event) => setDraftDaysCount(event.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                 
                </p>
              </div>
            )}
          </div>
         

          <div className="space-y-1.5">
            <Label className="inline-flex cursor-pointer items-center gap-2">
              <Checkbox
                checked={draftIsDaily}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setDraftIsDaily(checked);
                  setDraftDaysCount("");
                }}
              />
              <span className="font-medium">{t("dailyExpense")}</span>
            </Label>
       
          </div>

          {splitType === "individual" && (
            <div className="space-y-2">
              <Label htmlFor="expense-for-whom">{t("forWhom")}</Label>
              <Select id="expense-for-whom" defaultValue="one">
                <option value="one">{t("forOnePerson")}</option>
              </Select>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button onClick={handleApply}>{t("apply")}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
