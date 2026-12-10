"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowDownToLine, ArrowUpRight } from "lucide-react";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/UI/button";
import { Input } from "@/components/UI/input";
import {
  CategoryPicker,
  CategoryPickerTrigger,
} from "@/components/calculator/CategoryPicker";
import { CategoryBottomSheet } from "@/components/calculator/CategoryBottomSheet";
import { SavingsWalletWidget } from "./SavingsWalletWidget";
import { IncomeDestinationModal } from "./IncomeDestinationModal";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getCategoryById,
  getIncomeCategoryById,
} from "@/lib/categories";
import { useCreateIncome } from "@/lib/hooks/useIncomes";
import { useCreateTransaction } from "@/lib/hooks/useBudgetData";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useSavingsWallet } from "@/lib/hooks/useSavings";

type OperationType = "expense" | "income";
type IncomeTarget = "budget" | "savings";

interface DailyLimitCardProps {
  dailyLimit: number;
  freePool: number;
  daysLeft: number;
  budgetId: string;
  month: string;
  totalIncome: number;
  incomeRecordsTotal: number;
  fixedExpenses: number;
  savingsGoal: number;
  travelGoal: number;
  currentExpenses: number;
  savingsWithdrawnTotal: number;
}

export function DailyLimitCard({
  dailyLimit,
  freePool,
  daysLeft,
  budgetId,
  month,
  totalIncome,
  incomeRecordsTotal,
  fixedExpenses,
  savingsGoal,
  travelGoal,
  currentExpenses,
  savingsWithdrawnTotal,
}: DailyLimitCardProps) {
  const t = useTranslations("Dashboard.dailyLimit");
  const [operationType, setOperationType] = useState<OperationType>("expense");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [incomeCategoryId, setIncomeCategoryId] = useState("");
  const [note, setNote] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isCategorySheetOpen, setIsCategorySheetOpen] = useState(false);
  const [isIncomeDestinationOpen, setIsIncomeDestinationOpen] =
    useState(false);
  const [pickerOverride, setPickerOverride] = useState<
    "open" | "closed" | null
  >(null);
  const isMobile = useMediaQuery("(max-width: 768px)");
  const savingsWallet = useSavingsWallet();
  const createTransaction = useCreateTransaction(budgetId);
  const createIncome = useCreateIncome(month);
  const savingsBalance = savingsWallet.data?.balance ?? 0;

  const selectedCategory =
    getCategoryById(categoryId) ?? EXPENSE_CATEGORIES[0];
  const selectedIncomeCategory =
    getIncomeCategoryById(incomeCategoryId) ?? INCOME_CATEGORIES[0];
  const pickerCategories =
    operationType === "expense" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const pickerValue =
    operationType === "expense" ? categoryId : incomeCategoryId;
  const selectedPickerCategory =
    operationType === "expense"
      ? categoryId
        ? selectedCategory
        : undefined
      : incomeCategoryId
        ? selectedIncomeCategory
        : undefined;
  const progress =
    totalIncome > 0 ? Math.min(1, Math.max(0, freePool / totalIncome)) : 0;
  const radius = 78;
  const circumference = Math.PI * radius;
  const [animatedProgress, setAnimatedProgress] = useState(0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimatedProgress(progress));
    return () => cancelAnimationFrame(frame);
  }, [progress]);

  const dashOffset = circumference * (1 - animatedProgress);
  const incomeBoostPerDay =
    daysLeft > 0 && incomeRecordsTotal > 0
      ? Math.round(incomeRecordsTotal / daysLeft)
      : 0;
  const pending = createTransaction.isPending || createIncome.isPending;
  const obligatoryAndGoals = fixedExpenses + savingsGoal + travelGoal;

  useEffect(() => {
    if (pickerOverride === "open") {
      setIsPickerOpen(true);
      return;
    }
    setIsPickerOpen(Number(amount) > 0 && pickerOverride !== "closed");
  }, [amount, pickerOverride]);

  function handleAmountChange(value: string) {
    setAmount(value);
    if (Number(value) > 0 && pickerOverride !== "open") {
      setPickerOverride(null);
    }
  }

  function changeOperationType(type: OperationType) {
    setOperationType(type);
    setPickerOverride(null);
    setIsCategorySheetOpen(false);
    setIsIncomeDestinationOpen(false);
  }

  function togglePicker() {
    if (isPickerOpen) {
      setIsPickerOpen(false);
      setPickerOverride("closed");
      return;
    }
    setIsPickerOpen(true);
    setPickerOverride("open");
  }

  function closePicker() {
    setIsPickerOpen(false);
    setPickerOverride("closed");
  }

  function handleCategorySelect(id: string) {
    if (operationType === "expense") {
      setCategoryId(id);
    } else {
      setIncomeCategoryId(id);
    }
    setIsPickerOpen(false);
    setIsCategorySheetOpen(false);
    setPickerOverride("closed");
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const value = Number(amount);
    if (!value || value <= 0 || pending) return;

    if (operationType === "income") {
      setIsIncomeDestinationOpen(true);
      return;
    }

    if (!budgetId) return;
    createTransaction.mutate(
      {
        amount: value,
        category: selectedCategory.label,
        categoryIcon: selectedCategory.icon,
        note: note.trim(),
      },
      {
        onSuccess: () => {
          setAmount("");
          setNote("");
          setCategoryId("");
          setPickerOverride(null);
        },
      }
    );
  }

  function handleIncomeDestination(target: IncomeTarget) {
    const value = Number(amount);
    if (!value || value <= 0 || pending) return;

    createIncome.mutate(
      {
        amount: value,
        source: selectedIncomeCategory.label,
        note: note.trim(),
        month,
        date: new Date().toISOString(),
        toSavings: target === "savings",
      },
      {
        onSuccess: () => {
          setAmount("");
          setNote("");
          setIncomeCategoryId("");
          setPickerOverride(null);
          setIsIncomeDestinationOpen(false);
        },
      }
    );
  }

  return (
    <section className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-[0_10px_30px_rgba(31,77,63,0.18)] sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-white/5" />

      <div className="relative flex flex-col gap-8">
        <div>
          <div className="flex w-full items-center justify-between gap-2">
            <div className="inline-flex min-w-0 items-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-2 py-1.5 text-[10px] font-semibold tracking-normal sm:px-3 sm:text-[11px] sm:tracking-[0.12em]">
              <span className="h-2 w-2 rounded-full bg-[#F5C542]" />
              {t("badge")}
            </div>
            <p className="shrink-0 whitespace-nowrap text-[10px] text-white/75 sm:text-sm">
              {t("daysLeft", { count: daysLeft })}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 md:items-center lg:grid-cols-3 lg:items-end lg:gap-8">
            <div className="flex w-full flex-col items-center gap-6 text-center md:items-center md:text-center lg:contents">
              <div className="relative flex h-[170px] w-full max-w-[280px] shrink-0 items-end justify-center lg:justify-self-start">
                <svg
                  viewBox="0 0 200 120"
                  className="absolute inset-x-0 top-0 h-[132px] w-full"
                  aria-hidden="true"
                >
                  <path
                    d="M 22 100 A 78 78 0 0 1 178 100"
                    fill="none"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth={10}
                    strokeLinecap="round"
                  />
                  <path
                    d="M 22 100 A 78 78 0 0 1 178 100"
                    fill="none"
                    stroke="#F5C542"
                    strokeWidth={10}
                    strokeLinecap="round"
                    strokeDasharray={`${circumference} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 1000ms ease-out" }}
                  />
                </svg>
                <div className="relative px-4 pb-1 text-center">
                  <div className="flex items-end justify-center gap-1.5">
                    <span className="text-4xl font-bold leading-none tracking-tight sm:text-5xl">
                      {new Intl.NumberFormat("uk-UA").format(dailyLimit)}
                    </span>
                    <span className="mb-1 text-xl font-semibold sm:text-2xl">₴</span>
                  </div>
                  <p className="mt-2 text-sm text-white/70 sm:text-base">
                    {t("perDay")}
                  </p>
                </div>
              </div>

              <div className="w-full max-w-md md:max-w-none lg:max-w-none lg:justify-self-center lg:text-center">
                <p className="text-sm text-white/70">{t("freePool")}</p>
                <p className="mt-1 text-3xl font-semibold">
                  {formatCurrency(freePool)}
                </p>
                {incomeRecordsTotal > 0 ? (
                  <div className="mx-auto mt-3 flex max-w-md items-start gap-2 rounded-xl bg-[#E6F1EA] px-3 py-2 text-center text-xs font-medium leading-5 text-primary lg:mx-auto lg:text-center">
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {t("incomeBoost", {
                        income: formatCurrency(incomeRecordsTotal),
                        perDay: formatCurrency(incomeBoostPerDay),
                      })}
                    </span>
                  </div>
                ) : null}
                {savingsWithdrawnTotal > 0 ? (
                  <div className="mx-auto mt-2 flex max-w-md items-start gap-2 rounded-xl bg-white/10 px-3 py-2 text-center text-xs font-medium leading-5 text-[#F5C542] lg:mx-auto lg:text-center">
                    <ArrowDownToLine className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      {t("savingsWithdrawn", {
                        amount: formatCurrency(savingsWithdrawnTotal),
                      })}
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <SavingsWalletWidget
              balance={savingsBalance}
              month={month}
              className="w-full md:max-w-[320px] md:justify-self-end "
            />
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-white/20 pt-5 md:grid md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/20 md:text-left">
          <div className="flex items-center justify-between gap-3 md:block md:px-4 md:first:pl-0">
            <p className="text-xs leading-4 text-white/60 md:text-[11px]">
              {t("totalIncome")}
            </p>
            <p className="whitespace-nowrap text-lg font-semibold">
              {formatCurrency(totalIncome)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 md:block md:px-4 md:last:pr-0">
            <p className="text-xs leading-4 text-white/60 md:text-[11px]">
              {t("obligatoryAndGoals")}
            </p>
            <p className="whitespace-nowrap text-lg font-semibold">
              {formatCurrency(obligatoryAndGoals)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 md:block md:px-4 md:last:pr-0">
            <p className="text-xs leading-4 text-white/60 md:text-[11px]">
              {t("currentExpenses")}
            </p>
            <p className="whitespace-nowrap text-lg font-semibold text-[#F5A25D]">
              {formatCurrency(currentExpenses)}
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white p-5 text-foreground shadow-sm"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("operationType")}
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => changeOperationType("expense")}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                operationType === "expense"
                  ? "bg-white text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t("expense")}
            </button>
            <button
              type="button"
              onClick={() => changeOperationType("income")}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                operationType === "income"
                  ? "bg-[#F5C542] text-[#2D2A26] shadow-sm"
                  : "bg-[#F5C542]/15 text-[#7A5B00] hover:bg-[#F5C542]/25"
              }`}
            >
              {t("income")}
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:grid lg:grid-cols-[150px_minmax(0,1fr)_minmax(180px,220px)_auto] lg:items-start">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("amountLabel")}
              </label>
              <Input
                type="number"
                min="0"
                step="1"
                value={amount}
                onChange={(event) => handleAmountChange(event.target.value)}
                placeholder="0"
                className="h-11"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("noteLabel")}
              </label>
              <Input
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t("notePlaceholder")}
                className="h-11"
              />
            </div>

            <div className="min-w-0">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {operationType === "expense"
                  ? t("expenseCategory")
                  : t("incomeCategory")}
              </label>
              <CategoryPickerTrigger
                category={selectedPickerCategory}
                open={isMobile ? isCategorySheetOpen : isPickerOpen}
                onToggle={
                  isMobile
                    ? () => setIsCategorySheetOpen(true)
                    : togglePicker
                }
              />
            </div>

            <Button
              type="submit"
              disabled={pending || (operationType === "expense" && !budgetId)}
              className={`h-11 w-full px-6 lg:w-auto lg:self-end ${
                operationType === "income"
                  ? "!bg-[#F5C542] !text-[#2D2A26] hover:!bg-[#efbe2f]"
                  : "bg-primary text-primary-foreground hover:bg-primary/90"
              }`}
            >
              {pending
                ? t("saving")
                : operationType === "income"
                  ? t("addIncome")
                  : t("addExpense")}
            </Button>
          </div>

          {!isMobile ? (
            <CategoryPicker
              key={operationType}
              categories={pickerCategories}
              value={pickerValue}
              onChange={handleCategorySelect}
              open={isPickerOpen}
              onClose={closePicker}
            />
          ) : null}
        </form>

        <IncomeDestinationModal
          open={isIncomeDestinationOpen}
          onOpenChange={setIsIncomeDestinationOpen}
          amount={Number(amount) || 0}
          pending={createIncome.isPending}
          onSelect={handleIncomeDestination}
        />
      </div>

      {isMobile ? (
        <CategoryBottomSheet
          key={operationType}
          open={isCategorySheetOpen}
          onOpenChange={setIsCategorySheetOpen}
          categories={pickerCategories}
          value={pickerValue}
          onChange={handleCategorySelect}
        />
      ) : null}
    </section>
  );
}
