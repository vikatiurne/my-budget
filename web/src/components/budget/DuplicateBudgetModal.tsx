"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, ChevronDown, Copy } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Button } from "@/components/UI/button";
import { Label } from "@/components/UI/label";
import { getMonthName } from "@/utils/date";
import { cn } from "@/lib/utils";
import type { IBudgetUpdate } from "@/types/types";

interface DuplicateBudgetModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: IBudgetUpdate | null;
  existingBudgets: IBudgetUpdate[];
  pending: boolean;
  onConfirm: (payload: { sourceId: string; targetMonth: number; targetYear: number }) => void;
}

type SourceOption = {
  id: string;
  label: string;
  year: number;
  month: number;
  target: { year: number; month: number; value: string; label: string };
};

function budgetMonthKey(b: IBudgetUpdate): string | null {
  if (typeof b.month === "string" && b.month.includes("-")) {
    const parts = b.month.split("-");
    const yn = Number(parts[0]);
    const mn = Number(parts[1]);
    if (Number.isFinite(yn) && Number.isFinite(mn) && mn >= 1 && mn <= 12) {
      return `${yn}-${String(mn).padStart(2, "0")}`;
    }
  }
  const dateObj = b.date as { year?: string | number; mounth?: string | number; month?: string | number } | undefined;
  const year = dateObj?.year;
  const month = dateObj?.mounth ?? dateObj?.month;
  if (year !== undefined && month !== undefined && String(year) !== "" && String(month) !== "") {
    const yn = Number(year);
    const mn = Number(month);
    if (Number.isFinite(yn) && Number.isFinite(mn) && mn >= 1 && mn <= 12) {
      return `${yn}-${String(mn).padStart(2, "0")}`;
    }
  }
  const nameMatch = b.name?.match(/monthly budget\s*:\s*(\d{1,2})[_-](\d{4})/i);
  if (nameMatch) {
    const mn = Number(nameMatch[1]);
    const yn = Number(nameMatch[2]);
    if (Number.isFinite(yn) && Number.isFinite(mn) && mn >= 1 && mn <= 12) {
      return `${yn}-${String(mn).padStart(2, "0")}`;
    }
  }
  return null;
}

function parseBudgetMonth(b: IBudgetUpdate): { year: number; month: number } | null {
  const key = budgetMonthKey(b);
  if (!key) return null;
  const [y, m] = key.split("-");
  return { year: Number(y), month: Number(m) };
}

function monthLabel(year: number, month: number, locale: string): string {
  return `${getMonthName(month - 1, locale)} ${year}`;
}

function nextFreeMonth(
  afterYear: number,
  afterMonth: number,
  occupied: Set<string>,
  locale: string,
  maxSteps = 60
): { year: number; month: number; value: string; label: string } | null {
  for (let i = 1; i <= maxSteps; i++) {
    const d = new Date(afterYear, afterMonth - 1 + i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const value = `${year}-${String(month).padStart(2, "0")}`;
    if (!occupied.has(value)) {
      return { year, month, value, label: monthLabel(year, month, locale) };
    }
  }
  return null;
}

export function DuplicateBudgetModal({
  open,
  onOpenChange,
  source,
  existingBudgets,
  pending,
  onConfirm,
}: DuplicateBudgetModalProps) {
  const t = useTranslations("BudgetsPage.inspector");
  const locale = useLocale();

  const occupied = useMemo(() => {
    const keys = existingBudgets.map((b) => budgetMonthKey(b)).filter((k): k is string => Boolean(k));
    return new Set(keys);
  }, [existingBudgets]);

  const sourceOptions = useMemo<SourceOption[]>(() => {
    return existingBudgets
      .filter((b) => b.name.startsWith("monthly budget:"))
      .map((b) => {
        const ym = parseBudgetMonth(b);
        if (!ym) return null;
        const target = nextFreeMonth(ym.year, ym.month, occupied, locale);
        if (!target) return null;
        return {
          id: b._id,
          label: monthLabel(ym.year, ym.month, locale),
          year: ym.year,
          month: ym.month,
          target,
        } satisfies SourceOption;
      })
      .filter((x): x is SourceOption => Boolean(x))
      .sort((a, b) => (b.year - a.year) * 12 + (b.month - a.month));
  }, [existingBudgets, locale, occupied]);

  const [selectedId, setSelectedId] = useState<string>("");
  const [listOpen, setListOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const preferred =
      (source?._id && sourceOptions.some((o) => o.id === source._id) ? source._id : null) ??
      sourceOptions[0]?.id ??
      "";
    setSelectedId(preferred);
    setListOpen(false);
  }, [open, source?._id, sourceOptions]);

  useEffect(() => {
    if (!listOpen) return;
    function handlePointerDown(event: PointerEvent) {
      const targetNode = event.target as Node;
      if (triggerRef.current?.contains(targetNode) || listRef.current?.contains(targetNode)) return;
      setListOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [listOpen]);

  const selectedOption = sourceOptions.find((o) => o.id === selectedId) ?? sourceOptions[0] ?? null;
  const target = selectedOption?.target ?? null;
  const canSubmit = Boolean(selectedOption && target && !pending);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{t("duplicateTitle")}</DialogTitle>
          <DialogDescription>{t("duplicateDescription")}</DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-4">
          <div>
            <Label htmlFor="duplicate-source-trigger" className="mb-1.5 block">
              {t("sourceMonthLabel")}
            </Label>

            <div className="relative">
              <button
                id="duplicate-source-trigger"
                ref={triggerRef}
                type="button"
                disabled={pending || sourceOptions.length === 0}
                aria-haspopup="listbox"
                aria-expanded={listOpen}
                aria-controls="duplicate-source-listbox"
                onClick={() => setListOpen((v) => !v)}
                className={cn(
                  "flex h-11 w-full items-center justify-between rounded-xl border border-border bg-white px-4 py-2 text-left text-sm text-foreground outline-none transition",
                  "focus:border-primary focus:ring-2 focus:ring-ring/20",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  listOpen && "border-primary ring-2 ring-ring/20"
                )}
              >
                <span className={cn(!selectedOption && "text-muted-foreground")}>
                  {selectedOption?.label ?? t("sourceMonthPlaceholder")}
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                    listOpen && "rotate-180"
                  )}
                />
              </button>

              {listOpen && sourceOptions.length > 0 && (
                <div
                  id="duplicate-source-listbox"
                  ref={listRef}
                  role="listbox"
                  className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-xl"
                >
                  {sourceOptions.map((opt) => {
                    const isSelected = opt.id === selectedOption?.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          setSelectedId(opt.id);
                          setListOpen(false);
                        }}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition",
                          isSelected
                            ? "bg-primary/10 font-medium text-primary"
                            : "text-foreground hover:bg-muted"
                        )}
                      >
                        <span>{opt.label}</span>
                        {isSelected && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {target && (
            <div className="rounded-xl bg-muted/40 px-4 py-3 text-sm text-foreground">
              <p>
                {t("duplicateWillCreate")}{" "}
                <span className="font-semibold">{target.label}</span>
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              {t("cancel")}
            </Button>
            <Button
              type="button"
              disabled={!canSubmit}
              onClick={() => {
                if (!selectedOption || !target) return;
                onConfirm({ sourceId: selectedOption.id, targetMonth: target.month, targetYear: target.year });
              }}
            >
              <Copy className="h-4 w-4" />
              {t("duplicateConfirm")}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
