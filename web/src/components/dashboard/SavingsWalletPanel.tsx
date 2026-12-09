"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/UI/tabs";
import { formatCurrency } from "@/lib/format";
import {
  useDepositSavings,
  useWithdrawSavings,
} from "@/lib/hooks/useSavings";

interface SavingsWalletPanelProps {
  balance: number;
  month: string;
  onClose: () => void;
  showClose?: boolean;
}

type SavingsTab = "withdraw" | "deposit";

const QUICK_AMOUNTS = [2000, 5000];

export function SavingsWalletPanel({
  balance,
  month,
  onClose,
  showClose = false,
}: SavingsWalletPanelProps) {
  const t = useTranslations("Dashboard.savings");
  const withdraw = useWithdrawSavings(month);
  const deposit = useDepositSavings();
  const [tab, setTab] = useState<SavingsTab>("withdraw");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [depositAmount, setDepositAmount] = useState("");

  const withdrawValue = Number(withdrawAmount);
  const depositValue = Number(depositAmount);
  const canWithdraw =
    Number.isFinite(withdrawValue) &&
    withdrawValue > 0 &&
    withdrawValue <= balance &&
    !withdraw.isPending;
  const canDeposit =
    Number.isFinite(depositValue) && depositValue > 0 && !deposit.isPending;

  function handleWithdraw() {
    if (!canWithdraw) return;
    withdraw.mutate(withdrawValue, {
      onSuccess: () => onClose(),
    });
  }

  function handleDeposit(type: "add" | "set") {
    if (!canDeposit) return;
    deposit.mutate({ amount: depositValue, type }, { onSuccess: onClose });
  }

  return (
    <div>
      <div
        className={`flex items-start justify-between gap-3 ${showClose ? "pr-1" : "pr-8"}`}
      >
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#F5C542]" />
            <h2 className="text-lg font-bold text-foreground">
              {t("dialogTitle")}
            </h2>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("available", { amount: formatCurrency(balance) })}
          </p>
        </div>
        {showClose ? (
          <button
            type="button"
            aria-label={t("close")}
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as SavingsTab)}
        className="mt-4"
      >
        <TabsList className="w-full rounded-xl bg-muted/60 p-1">
          <TabsTrigger value="withdraw" className="flex-1 justify-center">
            {t("tabWithdraw")}
          </TabsTrigger>
          <TabsTrigger value="deposit" className="flex-1 justify-center">
            {t("tabDeposit")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="withdraw" className="mt-4 space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            {t("withdrawDescription", { amount: formatCurrency(balance) })}
          </p>

          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((amount) => (
              <Button
                key={amount}
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                disabled={amount > balance}
                onClick={() => setWithdrawAmount(String(amount))}
              >
                {formatCurrency(amount)}
              </Button>
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="rounded-full"
              disabled={balance <= 0}
              onClick={() => setWithdrawAmount(String(balance))}
            >
              {t("all")}
            </Button>
          </div>

          <div>
            <label
              htmlFor="savings-withdraw-amount"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              {t("withdrawAmountLabel")}
            </label>
            <Input
              id="savings-withdraw-amount"
              type="number"
              min="0"
              max={balance}
              step="1"
              inputMode="decimal"
              value={withdrawAmount}
              onChange={(event) => setWithdrawAmount(event.target.value)}
              placeholder="0"
            />
          </div>

          <Button
            type="button"
            className="w-full"
            disabled={!canWithdraw}
            onClick={handleWithdraw}
          >
            {withdraw.isPending ? t("processing") : t("withdrawButton")}
          </Button>
        </TabsContent>

        <TabsContent value="deposit" className="mt-4 space-y-4">
          <p className="text-sm leading-6 text-muted-foreground">
            {t("depositDescription")}
          </p>

          <div>
            <label
              htmlFor="savings-deposit-amount"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground"
            >
              {t("depositAmountLabel")}
            </label>
            <Input
              id="savings-deposit-amount"
              type="number"
              min="0"
              step="1"
              inputMode="decimal"
              value={depositAmount}
              onChange={(event) => setDepositAmount(event.target.value)}
              placeholder="0"
            />
          </div>

          <Button
            type="button"
            className="w-full bg-[#F5C542] text-[#2D2A26] hover:bg-[#efbe2f]"
            disabled={!canDeposit}
            onClick={() => handleDeposit("add")}
          >
            {deposit.isPending ? t("processing") : t("addButton")}
          </Button>

          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={!canDeposit}
            onClick={() => handleDeposit("set")}
          >
            {t("setExactButton")}
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
}
