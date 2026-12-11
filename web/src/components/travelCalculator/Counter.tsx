"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

interface CounterProps {
  value: number;
  onChange: (next: number) => void;
  unit: string;
  min?: number;
  max?: number;
}

export function Counter({
  value,
  onChange,
  unit,
  min = 1,
  max = 99,
}: CounterProps) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  function commit(next: number) {
    const clamped = Math.min(max, Math.max(min, next));
    onChange(clamped);
    setDraft(String(clamped));
  }

  function handleInput(raw: string) {
    const digits = raw.replace(/[^\d]/g, "");
    setDraft(digits);
    const parsed = Number.parseInt(digits, 10);
    if (Number.isFinite(parsed)) {
      const clamped = Math.min(max, Math.max(min, parsed));
      if (clamped !== value) onChange(clamped);
    }
  }

  function handleBlur() {
    const parsed = Number.parseInt(draft, 10);
    commit(Number.isFinite(parsed) ? parsed : value);
  }

  return (
    <div className="flex h-11 w-full min-w-0 items-center justify-between gap-1 rounded-xl border border-border bg-white px-1 sm:px-2">
      <button
        type="button"
        aria-label="-"
        onClick={() => commit(value - 1)}
        className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted disabled:opacity-40 sm:w-8"
        disabled={value <= min}
      >
        <Minus className="h-4 w-4" />
      </button>
      <div className="flex min-w-0 items-center gap-1">
        <input
          value={draft}
          onChange={(event) => handleInput(event.target.value)}
          onBlur={handleBlur}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          inputMode="numeric"
          aria-label={unit}
          className="w-5 min-w-0 bg-transparent text-center text-sm font-semibold text-foreground outline-none sm:w-12"
        />
        <span className="truncate text-[11px] text-muted-foreground sm:text-sm">{unit}</span>
      </div>
      <button
        type="button"
        aria-label="+"
        onClick={() => commit(value + 1)}
        className="inline-flex h-8 w-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted disabled:opacity-40 sm:w-8"
        disabled={value >= max}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
