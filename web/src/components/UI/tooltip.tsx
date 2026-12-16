"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type TooltipAlign = "start" | "center" | "end";

interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactNode;
  align?: TooltipAlign;
  className?: string;
  wrapperClassName?: string;
}

const alignClasses: Record<TooltipAlign, string> = {
  start: "left-0",
  center: "left-1/2 -translate-x-1/2",
  end: "right-0",
};

function Tooltip({
  content,
  children,
  align = "center",
  className,
  wrapperClassName,
}: TooltipProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <span
      className={cn("relative inline-flex w-full", wrapperClassName)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && (
        <span
          role="tooltip"
          className={cn(
            "pointer-events-none absolute top-full z-30 mt-2 w-60 max-w-[calc(100vw-2rem)] rounded-lg bg-foreground px-3 py-2 text-center text-xs font-medium leading-snug text-background shadow-lg",
            alignClasses[align],
            className
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}

export { Tooltip };
