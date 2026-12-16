"use client";

import { useLocale, useTranslations } from "next-intl";
import { Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Button } from "@/components/UI/button";
import { getMonthName } from "@/utils/date";
import type { IBudgetUpdate } from "@/types/types";

interface DeleteBudgetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budget: IBudgetUpdate | null;
  pending: boolean;
  onConfirm: () => void;
}

function budgetLabel(budget: IBudgetUpdate | null, locale: string): string {
  if (!budget) return "";
  const raw =
    budget.month ||
    `${budget.date?.year ?? ""}-${String(budget.date?.mounth ?? "").padStart(2, "0")}`;
  const [y, m] = raw.split("-");
  const year = Number(y);
  const month = Number(m);
  if (Number.isFinite(year) && Number.isFinite(month) && month >= 1 && month <= 12) {
    return `${getMonthName(month - 1, locale)} ${year}`;
  }
  const nameMatch = budget.name?.match(/monthly budget:(\d{1,2})_(\d{4})/);
  if (nameMatch) {
    return `${getMonthName(Number(nameMatch[1]) - 1, locale)} ${nameMatch[2]}`;
  }
  return budget.name;
}

export function DeleteBudgetDialog({
  open,
  onOpenChange,
  budget,
  pending,
  onConfirm,
}: DeleteBudgetDialogProps) {
  const t = useTranslations("BudgetsPage.inspector");
  const locale = useLocale();
  const label = budgetLabel(budget, locale);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t("deleteTitle")}</DialogTitle>
          <DialogDescription>
            {t("deleteDescription", { month: label || "—" })}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            {t("cancel")}
          </Button>
          <Button
            type="button"
            disabled={pending || !budget}
            onClick={onConfirm}
            className="bg-red-600 text-white hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" />
            {t("delete")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
