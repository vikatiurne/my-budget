"use client";

import { useTranslations } from "next-intl";
import { PiggyBank, Wallet } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { formatCurrency } from "@/lib/format";

type IncomeTarget = "budget" | "savings";

interface IncomeDestinationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  amount: number;
  pending?: boolean;
  onSelect: (target: IncomeTarget) => void;
}

export function IncomeDestinationModal({
  open,
  onOpenChange,
  amount,
  pending = false,
  onSelect,
}: IncomeDestinationModalProps) {
  const t = useTranslations("Dashboard.incomeDestination");
  const isMobile = useMediaQuery("(max-width: 768px)");

  const content = (
    <div className="space-y-4">
      <div className="rounded-xl bg-muted/60 px-4 py-3 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          {t("amountLabel")}
        </p>
        <p className="mt-1 text-2xl font-bold text-foreground">
          {formatCurrency(amount)}
        </p>
      </div>

      <div className="grid gap-2">
        <button
          type="button"
          onClick={() => onSelect("budget")}
          disabled={pending}
          className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 text-left transition hover:border-primary/40 hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Wallet className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-foreground">
              {t("toBudget")}
            </span>
            <span className="block text-xs text-muted-foreground">
              {t("toBudgetHint")}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelect("savings")}
          disabled={pending}
          className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 text-left transition hover:border-[#F5C542]/60 hover:bg-[#F5C542]/10 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5C542]/20 text-[#7A5B00]">
            <PiggyBank className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-foreground">
              {t("toSavings")}
            </span>
            <span className="block text-xs text-muted-foreground">
              {t("toSavingsHint")}
            </span>
          </span>
        </button>
      </div>

      <Button
        type="button"
        variant="outline"
        onClick={() => onOpenChange(false)}
        disabled={pending}
        className="w-full"
      >
        {t("cancel")}
      </Button>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          closeLabel={t("cancel")}
          overlayLabel={t("cancel")}
          className="max-h-[90dvh] gap-4 overflow-y-auto overscroll-contain rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>{t("title")}</SheetTitle>
            <p className="text-sm text-muted-foreground">{t("description")}</p>
          </SheetHeader>
          {content}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}
