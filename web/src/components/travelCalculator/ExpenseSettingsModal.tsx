"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/UI/sheet";
import { Button } from "@/components/UI/button";
import { Checkbox } from "@/components/UI/checkbox";
import { Input } from "@/components/UI/input";
import { Label } from "@/components/UI/label";
import { useMediaQuery } from "@/hooks/useMediaQuery";

interface ExpenseSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quantity: number;
  isDaily: boolean;
  daysCount: number;
  days: number;
  onApply: (quantity: number, isDaily: boolean, daysCount: number) => void;
}

export function ExpenseSettingsModal({
  open,
  onOpenChange,
  quantity,
  isDaily,
  daysCount,
  days,
  onApply,
}: ExpenseSettingsModalProps) {
  const t = useTranslations("TravelCalculator");
  const isMobile = useMediaQuery("(max-width: 767px)");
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

  const settingsContent = (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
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

        {!draftIsDaily ? (
          <div className="animate-expense-days-in space-y-2">
            <Label htmlFor="expense-days-count">
              {t("daysCountLabel")}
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
              {t("daysCountHint", { days: maxDays })}
            </p>
          </div>
        ) : null}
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
        <p className="text-xs text-muted-foreground">{t("dailyExpenseHint")}</p>
      </div>

      <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          {t("cancel")}
        </Button>
        <Button onClick={handleApply}>{t("apply")}</Button>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          closeLabel={t("close")}
          overlayLabel={t("close")}
          className="max-h-[80vh] gap-4 overflow-y-auto overscroll-contain rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>{t("expenseSettingsTitle")}</SheetTitle>
          </SheetHeader>
          {settingsContent}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("expenseSettingsTitle")}</DialogTitle>
        </DialogHeader>
        {settingsContent}
      </DialogContent>
    </Dialog>
  );
}
