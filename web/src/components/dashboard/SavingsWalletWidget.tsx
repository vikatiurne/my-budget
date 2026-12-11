"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { Popover } from "@/components/UI/popover";
import { Sheet, SheetContent } from "@/components/UI/sheet";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { SavingsWalletCard } from "./SavingsWalletCard";
import { SavingsWalletPanel } from "./SavingsWalletPanel";

interface SavingsWalletWidgetProps {
  balance: number;
  month: string;
  className?: string;
}

export function SavingsWalletWidget({
  balance,
  month,
  className,
}: SavingsWalletWidgetProps) {
  const t = useTranslations("Dashboard.savings");
  const [open, setOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 767px)");
  const anchorRef = useRef<HTMLDivElement>(null);

  return (
    <>
      <div ref={anchorRef} className={cn("w-full", className)}>
        <SavingsWalletCard
          balance={balance}
          open={open}
          onManage={() => setOpen((current) => !current)}
        />
      </div>

      {open && !isMobile ? (
        <Popover
          open={open}
          onOpenChange={setOpen}
          anchorRef={anchorRef}
          width={380}
          estimatedHeight={520}
          align="end"
        >
          <SavingsWalletPanel
            balance={balance}
            month={month}
            onClose={() => setOpen(false)}
            showClose
          />
        </Popover>
      ) : null}

      {isMobile ? (
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetContent
            side="bottom"
            closeLabel={t("close")}
            overlayLabel={t("close")}
            className="max-h-[90dvh] gap-0 overflow-y-auto overscroll-contain rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
          >
            <SavingsWalletPanel
              balance={balance}
              month={month}
              onClose={() => setOpen(false)}
            />
          </SheetContent>
        </Sheet>
      ) : null}
    </>
  );
}
