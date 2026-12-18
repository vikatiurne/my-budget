"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMediaQuery } from "@/hooks/useMediaQuery";

export interface ResponsiveDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  variant?: "modal" | "sheet";
}

export function ResponsiveDialog({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  footer,
  variant = "modal",
}: ResponsiveDialogProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (!open) return null;

  const useSheet = variant === "sheet" || !isDesktop;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-x-hidden">
      {useSheet ? (
        <ResponsiveSheet
          open={open}
          onOpenChange={onOpenChange}
          title={title}
          subtitle={subtitle}
          footer={footer}
        >
          {children}
        </ResponsiveSheet>
      ) : (
        <ResponsiveModal
          open={open}
          onOpenChange={onOpenChange}
          title={title}
          subtitle={subtitle}
          footer={footer}
        >
          {children}
        </ResponsiveModal>
      )}
    </div>
  );
}

function ResponsiveModal({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  footer,
}: ResponsiveDialogProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 w-full sm:max-w-lg rounded-3xl border border-border bg-white p-6 shadow-2xl max-h-[85vh] overflow-hidden",
          "flex flex-col"
        )}
      >
        <button
          type="button"
          aria-label="Close"
          onClick={() => onOpenChange(false)}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground z-20"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex flex-col gap-1 mb-2">
          <h2 className="text-2xl font-bold tracking-tight text-foreground">{title}</h2>
          {subtitle && (
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          )}
        </div>
        <div className="flex-1 overflow-y-auto space-y-4 overflow-x-hidden">
          {children}
        </div>
        {footer && <div className="mt-auto w-full">{footer}</div>}
      </div>
    </>
  );
}

function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  footer,
}: ResponsiveDialogProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Close sheet"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={() => onOpenChange(false)}
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "fixed z-50 flex flex-col border-t border-border bg-white p-4 shadow-2xl max-h-[85vh] overflow-hidden sm:p-6",
          "bottom-0 left-0 right-0 w-full rounded-t-3xl"
        )}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-bold text-foreground">{title}</h2>
            {subtitle && (
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => onOpenChange(false)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground z-20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="h-1 w-8 bg-border rounded-full mx-auto mb-2" />
        <div className="flex-1 overflow-y-auto space-y-4 overflow-x-hidden">
          {children}
        </div>
        {footer && <div className="mt-auto w-full">{footer}</div>}
      </div>
    </>
  );
}
