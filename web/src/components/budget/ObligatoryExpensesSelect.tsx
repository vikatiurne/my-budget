"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/UI/badge";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Label } from "@/components/UI/label";
import { formatCurrency } from "@/lib/format";
import type { IObligatoryExpense } from "@/types/types";

interface ObligatoryExpensesSelectProps {
  value: IObligatoryExpense[];
  onChange: (value: IObligatoryExpense[]) => void;
}

type Draft =
  | { type: "standard"; name: string }
  | { type: "custom" }
  | null;

const CATEGORY_KEYS = [
  "rent",
  "utilities",
  "internet",
  "credit",
  "insurance",
  "transport",
  "security",
  "tv",
] as const;

function parseAmount(value: string): number {
  const parsed = Number.parseFloat(value.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function ObligatoryExpensesSelect({
  value,
  onChange,
}: ObligatoryExpensesSelectProps) {
  const t = useTranslations("HomeEmpty");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft>(null);
  const [draftName, setDraftName] = useState("");
  const [draftAmount, setDraftAmount] = useState("");

  const categories = CATEGORY_KEYS.map((key) => ({
    key,
    label: t(`category${key.charAt(0).toUpperCase()}${key.slice(1)}`),
  }));

  const normalizedQuery = query.trim().toLocaleLowerCase();
  const availableCategories = categories.filter(
    (category) =>
      !value.some(
        (item) =>
          item.name.toLocaleLowerCase() === category.label.toLocaleLowerCase()
      ) &&
      (!normalizedQuery ||
        category.label.toLocaleLowerCase().includes(normalizedQuery))
  );

  const total = value.reduce((sum, item) => sum + item.amount, 0);
  const draftNameValue = draft?.type === "custom" ? draftName.trim() : draft?.type === "standard" ? draft.name : "";
  const draftAmountValue = parseAmount(draftAmount);
  const canAddDraft = Boolean(draftNameValue) && draftAmountValue > 0;

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  function resetDraft() {
    setDraft(null);
    setDraftName("");
    setDraftAmount("");
  }

  function startStandard(name: string) {
    setDraft({ type: "standard", name });
    setDraftName("");
    setDraftAmount("");
    setOpen(false);
    setQuery("");
  }

  function startCustom() {
    setDraft({ type: "custom" });
    setDraftName(query.trim());
    setDraftAmount("");
    setOpen(false);
    setQuery("");
  }

  function addExpense() {
    if (!draft || !canAddDraft) return;

    const name = draft.type === "custom" ? draftName.trim() : draft.name;
    if (!name) return;

    const existingIndex = value.findIndex(
      (item) => item.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );

    if (existingIndex >= 0) {
      const next = [...value];
      next[existingIndex] = {
        name: next[existingIndex].name,
        amount: next[existingIndex].amount + draftAmountValue,
      };
      onChange(next);
    } else {
      onChange([...value, { name, amount: draftAmountValue }]);
    }

    resetDraft();
  }

  function removeExpense(index: number) {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div ref={containerRef}>
      <Label htmlFor="obligatory-search" className="mb-1.5 block">
        {t("obligatoryLabel")}
      </Label>

      <div className="relative">
        <div
          onClick={() => {
            inputRef.current?.focus();
            setOpen(true);
          }}
          className="relative flex min-h-10 w-full cursor-text flex-wrap items-start gap-2 rounded-xl border border-border bg-white py-1.5 pl-2 pr-8 text-sm transition focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/20"
        >
          {value.map((item, index) => (
            <Badge
              key={`${item.name}-${index}`}
              role="button"
              tabIndex={0}
              aria-label={`${t("obligatoryRemove")} ${item.name}`}
              onClick={(event) => {
                event.stopPropagation();
                removeExpense(index);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  event.stopPropagation();
                  removeExpense(index);
                }
              }}
              className="group/chip cursor-pointer gap-1.5 border border-border bg-white px-2 py-0.5 text-xs font-medium text-foreground transition hover:border-red-500 hover:bg-red-500 hover:text-white"
            >
              <span>{item.name}</span>
              <span className="text-muted-foreground transition group-hover/chip:text-white/80">
                {formatCurrency(item.amount)}
              </span>
            </Badge>
          ))}

          <input
            id="obligatory-search"
            ref={inputRef}
            role="combobox"
            aria-expanded={open}
            aria-controls="obligatory-categories"
            aria-autocomplete="list"
            aria-label={t("obligatoryLabel")}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
            placeholder={
              value.length === 0
                ? t("obligatorySearchPlaceholder")
                : `+ ${t("obligatoryAdd")}`
            }
            className="h-7 min-w-[120px] flex-1 border-0 bg-transparent px-1 text-sm text-foreground outline-none placeholder:text-muted-foreground/80"
          />
          <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
        </div>

        {open && (
          <div
            id="obligatory-categories"
            role="listbox"
            className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-border bg-white p-1 shadow-xl"
          >
            {availableCategories.length > 0 ? (
              availableCategories.map((category) => (
                <button
                  key={category.key}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => startStandard(category.label)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm text-foreground transition hover:bg-muted"
                >
                  <span>{category.label}</span>
                  <Plus className="h-4 w-4 text-muted-foreground" />
                </button>
              ))
            ) : normalizedQuery ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                {t("obligatoryNoResults")}
              </p>
            ) : null}

            <button
              type="button"
              onClick={startCustom}
              className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-border px-3 py-2 text-left text-sm font-medium text-primary transition hover:bg-muted"
            >
              <Plus className="h-4 w-4" />
              {t("obligatoryAddCustom")}
            </button>
          </div>
        )}
      </div>

      {draft && (
        <div className="mt-2 rounded-xl border border-border bg-muted/40 p-2.5">
          {draft.type === "custom" ? (
            <div className="grid gap-2 sm:grid-cols-[1fr_120px]">
              <Input
                autoFocus={!draftName}
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                placeholder={t("obligatoryCustomNamePlaceholder")}
                aria-label={t("obligatoryCustomNamePlaceholder")}
                className="h-9 py-2"
              />
              <Input
                autoFocus={Boolean(draftName)}
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={draftAmount}
                onChange={(event) => setDraftAmount(event.target.value)}
                placeholder={t("obligatoryAmountPlaceholder")}
                aria-label={t("obligatoryAmountLabel")}
                className="h-9 py-2"
              />
              <div className="flex gap-2 sm:col-span-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={!canAddDraft}
                  onClick={addExpense}
                >
                  {t("obligatoryAdd")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={resetDraft}
                >
                  {t("obligatoryCancel")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm font-medium text-foreground">
                {draft.name}
              </p>
              <Input
                autoFocus
                type="number"
                min="0"
                step="1"
                inputMode="decimal"
                value={draftAmount}
                onChange={(event) => setDraftAmount(event.target.value)}
                placeholder={t("obligatoryAmountPlaceholder")}
                aria-label={t("obligatoryAmountLabel")}
                className="h-9 py-2 sm:w-32"
              />
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  disabled={!canAddDraft}
                  onClick={addExpense}
                >
                  {t("obligatoryAdd")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={resetDraft}
                >
                  {t("obligatoryCancel")}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-2 flex items-center justify-between rounded-xl bg-muted/60 px-3 py-1.5 text-sm">
        <span className="text-muted-foreground">{t("obligatoryTotal")}</span>
        <span className="font-bold text-foreground">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}
