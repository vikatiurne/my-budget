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
    <div className="flex h-11 items-center justify-between rounded-xl border border-border bg-white px-2">
      <button
        type="button"
        aria-label="-"
        onClick={() => commit(value - 1)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted disabled:opacity-40"
        disabled={value <= min}
      >
        <Minus className="h-4 w-4" />
      </button>
      <div className="flex items-center gap-1.5">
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
          className="w-12 bg-transparent text-center text-sm font-semibold text-foreground outline-none"
        />
        <span className="text-sm text-muted-foreground">{unit}</span>
      </div>
      <button
        type="button"
        aria-label="+"
        onClick={() => commit(value + 1)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted disabled:opacity-40"
        disabled={value >= max}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
