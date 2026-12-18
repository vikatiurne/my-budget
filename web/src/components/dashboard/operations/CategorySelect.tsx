'use client';

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CategoryOption {
  value: string;
  label: string;
  group?: "expense" | "income";
}

interface CategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: CategoryOption[];
  placeholder: string;
  ariaLabel: string;
}

export function CategorySelect({
  value,
  onChange,
  options,
  placeholder,
  ariaLabel,
}: CategorySelectProps) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const selected = options.find((o) => o.value === value);
  const label = selected?.label ?? placeholder;

  const expenseOptions = options.filter((o) => o.group === "expense");
  const incomeOptions = options.filter((o) => o.group === "income");
  const plainOptions = options.filter((o) => !o.group);

  function renderOption(opt: CategoryOption) {
    const isSelected = opt.value === value;
    return (
      <button
        key={opt.value}
        type="button"
        role="option"
        aria-selected={isSelected}
        onClick={() => {
          onChange(opt.value);
          setOpen(false);
        }}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition",
          isSelected ? "bg-primary/10 font-medium text-primary" : "text-foreground hover:bg-muted"
        )}
      >
        <span className="truncate">{opt.label}</span>
        {isSelected && <Check className="h-4 w-4 shrink-0" />}
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-11 w-full items-center justify-between rounded-xl border border-border bg-white px-4 py-2 text-left text-sm text-foreground outline-none transition",
          "focus:border-primary focus:ring-2 focus:ring-ring/20",
          open && "border-primary ring-2 ring-ring/20"
        )}
      >
        <span className={cn("truncate", !selected && "text-muted-foreground")}>{label}</span>
        <ChevronDown className={cn("ml-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

    {open && (
        <div
          ref={listRef}
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-xl border border-border bg-white py-1 shadow-xl"
        >
          <div className="max-h-72 overflow-y-auto overflow-x-hidden px-1 pr-2 [scrollbar-gutter:stable]">
            {plainOptions.map(renderOption)}
            {expenseOptions.length > 0 && (
              <>
                <div className="truncate px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Витрати
                </div>
                {expenseOptions.map(renderOption)}
              </>
            )}
            {incomeOptions.length > 0 && (
              <>
                <div className="truncate px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Доходи
                </div>
                {incomeOptions.map(renderOption)}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
