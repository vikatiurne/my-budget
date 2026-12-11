"use client";

import { useEffect, useState, type RefObject, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

interface PopoverPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
}

interface PopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  width?: number;
  minWidth?: number;
  estimatedHeight?: number;
  align?: "start" | "center" | "end";
  padding?: string;
  surfaceClassName?: string;
  className?: string;
}

const VIEWPORT_MARGIN = 16;
const ANCHOR_GAP = 8;

export function Popover({
  open,
  onOpenChange,
  anchorRef,
  children,
  width = 380,
  minWidth = 280,
  estimatedHeight = 520,
  align = "end",
  padding = "p-5",
  surfaceClassName = "bg-white",
  className,
}: PopoverProps) {
  const [position, setPosition] = useState<PopoverPosition | null>(null);

  useEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;

      const rect = anchor.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const popoverWidth = Math.min(
        Math.max(width, minWidth),
        viewportWidth - VIEWPORT_MARGIN * 2
      );

      let left =
        align === "end"
          ? rect.right - popoverWidth
          : align === "start"
            ? rect.left
            : rect.left + rect.width / 2 - popoverWidth / 2;

      left = Math.min(
        Math.max(left, VIEWPORT_MARGIN),
        viewportWidth - popoverWidth - VIEWPORT_MARGIN
      );

      let top = rect.bottom + ANCHOR_GAP;
      let maxHeight = viewportHeight - top - VIEWPORT_MARGIN;

      if (maxHeight < Math.min(estimatedHeight, 360)) {
        const topAbove = rect.top - ANCHOR_GAP - estimatedHeight;
        if (topAbove >= VIEWPORT_MARGIN) {
          top = topAbove;
          maxHeight = estimatedHeight;
        }
      }

      setPosition({
        top,
        left,
        width: popoverWidth,
        maxHeight: Math.max(200, maxHeight),
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [anchorRef, align, estimatedHeight, minWidth, open, width]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onOpenChange, open]);

  if (!open || !position) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50"
      onMouseDown={() => onOpenChange(false)}
    >
      <div
        role="dialog"
        style={{
          top: position.top,
          left: position.left,
          width: position.width,
          maxHeight: position.maxHeight,
        }}
        onMouseDown={(event) => event.stopPropagation()}
        className={cn(
          "fixed z-50 overflow-y-auto overscroll-contain rounded-2xl border border-border shadow-xl",
          surfaceClassName,
          padding,
          className
        )}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}
