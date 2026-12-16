"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/format";
import { SavingsJarIcon } from "./SavingsJarIcon";

interface SavingsWalletCardProps {
  balance: number;
  onManage: () => void;
  open?: boolean;
}

export function SavingsWalletCard({
  balance,
  onManage,
  open = false,
}: SavingsWalletCardProps) {
  const t = useTranslations("Dashboard.savings");

  return (
    <button
      type="button"
      onClick={onManage}
      aria-haspopup="dialog"
      aria-expanded={open}
      className={cn(
        "group flex w-full cursor-pointer items-start gap-3 rounded-2xl border border-white/20 bg-white/10 p-3.5 text-left transition hover:bg-white/15 md:p-4",
        open && "bg-white/15 ring-1 ring-white/25"
      )}
    >
      <SavingsJarIcon
        balance={balance}
        maxBalance={50000}
        className="h-10 w-10 shrink-0 md:h-12 md:w-12"
      />

      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#F5C542]">
          {t("cardTitle")}
        </span>
        <span className="mt-1 block text-2xl font-bold leading-tight text-white">
          {formatCurrency(balance)}
        </span>
        <span className="mt-1 block text-xs leading-4 text-white/60">
          {t("cardHint")}
        </span>
      </span>

      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition group-hover:bg-white/15">
        {t("manage")}
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 transition-transform",
            open && "rotate-180"
          )}
        />
      </span>
    </button>
  );
}
