"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Container from "@/components/containers/Container";
import { CreateBudgetModal } from "@/components/budget/CreateBudgetModal";
import { DuplicateBudgetModal } from "@/components/budget/DuplicateBudgetModal";
import { DeleteBudgetDialog } from "@/components/budget/DeleteBudgetDialog";
import { AuthModal } from "@/components/auth/AuthModal";
import { Badge } from "@/components/UI/badge";
import { Button } from "@/components/UI/button";
import { Card, CardContent } from "@/components/UI/card";
import Loader from "@/components/UI/Loader";
import { useAllBudgetQuery } from "@/hooks/useAllBudgetsQuery";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useTripsQuery } from "@/hooks/useTripsQuery";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteBudget, duplicateBudget, getBudgetById } from "@/utils/api";
import { currentMonthYear } from "@/utils/currentMonthYear";
import { getDaysLeftInMonth, getMonthName } from "@/utils/date";
import type { IBudgetUpdate } from "@/types/types";

type PeriodFilter = "3m" | "6m" | "year" | "all";

function monthKey(item: IBudgetUpdate): string {
  if (item.month) return item.month;
  const y = item.date?.year ?? "";
  const m = String(item.date?.mounth ?? "").padStart(2, "0");
  return `${y}-${m}`;
}

function parseMonth(item: IBudgetUpdate): { year: number; month: number } {
  const [y, m] = monthKey(item).split("-");
  return { year: Number(y), month: Number(m) };
}

function monthsDiff(aYear: number, aMonth: number, bYear: number, bMonth: number): number {
  return (aYear - bYear) * 12 + (aMonth - bMonth);
}

function getDaysInPeriod(item: IBudgetUpdate): number {
  const { year, month } = parseMonth(item);
  const now = new Date();
  const isCurrent = year === now.getFullYear() && month === now.getMonth() + 1;
  if (isCurrent) return getDaysLeftInMonth(now);
  if (!year || !month) return 0;
  return new Date(year, month, 0).getDate();
}

function getIncome(item: IBudgetUpdate): number {
  if (item.income && item.income > 0) return item.income;
  if (item.monthly_income && item.monthly_income > 0) return item.monthly_income;
  return 0;
}

function getObligatoryTotal(item: IBudgetUpdate): number {
  const total = (item.obligatory_expenses ?? []).reduce((s, e) => s + e.amount, 0);
  return total > 0 ? total : item.fixed_expenses ?? 0;
}

function getFreePool(item: IBudgetUpdate): number {
  return item.free_pool ?? item.budget ?? 0;
}

function getMonthlyLabel(item: IBudgetUpdate, locale: string): string {
  const { year, month } = parseMonth(item);
  if (!year || !month) return item.name;
  return `${getMonthName(month - 1, locale)} ${year}`;
}

export function BudgetsPage() {
  const t = useTranslations("BudgetsPage");
  const { tbg, tb, tm } = {
    tbg: useTranslations("Budget"),
    tb: useTranslations("Buttons"),
    tm: useTranslations("Messages"),
  };
  const locale = useLocale();
  const { isAuth, isLoading: isAuthLoading, userId } = useAuthContext();
  const queryClient = useQueryClient();
  const budgetsQuery = useAllBudgetQuery();
  const tripsQuery = useTripsQuery();
  const [filter, setFilter] = useState<PeriodFilter>("3m");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState(12);
  const [modalOpen, setModalOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const now = currentMonthYear();
  const nowYear = Number(now.year);
  const nowMonth = Number(now.mounth);

  const monthlyBudgets = useMemo(() => {
    const items = (budgetsQuery.data ?? []).filter((b) =>
      b.name.startsWith("monthly budget:")
    );
    return items.sort((a, b) => {
      const ka = monthKey(a);
      const kb = monthKey(b);
      return kb.localeCompare(ka);
    });
  }, [budgetsQuery.data]);

  const filtered = useMemo(() => {
    const limitMap: Record<PeriodFilter, number | null> = {
      "3m": 3,
      "6m": 6,
      year: 12,
      all: null,
    };
    const limit = limitMap[filter];
    if (limit === null) return monthlyBudgets;
    return monthlyBudgets.filter((item) => {
      const { year, month } = parseMonth(item);
      const diff = monthsDiff(nowYear, nowMonth, year, month);
      return diff >= 0 && diff < limit;
    });
  }, [monthlyBudgets, filter, nowYear, nowMonth]);

  useEffect(() => {
    setVisibleCount(12);
  }, [filter]);

  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedId(null);
      return;
    }
    if (selectedId && filtered.some((b) => b._id === selectedId)) return;
    setSelectedId(filtered[0]._id);
  }, [filtered, selectedId]);

  const visibleRows = filter === "all" ? filtered.slice(0, visibleCount) : filtered;
  const canLoadMore = filter === "all" && visibleCount < filtered.length;

  const detailQuery = useQuery({
    queryKey: ["budgetById", selectedId],
    queryFn: () => getBudgetById(selectedId as string),
    enabled: Boolean(selectedId) && isAuth,
    retry: false,
  });

  const duplicateMutation = useMutation({
    mutationFn: (payload: { id: string; targetMonth: number; targetYear: number }) =>
      duplicateBudget(payload.id, { targetMonth: payload.targetMonth, targetYear: payload.targetYear }),
    onSuccess: async (created) => {
      if (created?._id) {
        queryClient.setQueryData<IBudgetUpdate[]>(["budgets", userId], (old) => {
          const list = old ?? [];
          return list.some((b) => b._id === created._id) ? list : [...list, created];
        });

        const { year, month } = parseMonth(created);
        const diff = monthsDiff(nowYear, nowMonth, year, month);
        const limitMap: Record<PeriodFilter, number | null> = { "3m": 3, "6m": 6, year: 12, all: null };
        const limit = limitMap[filter];
        if (limit !== null && (diff < 0 || diff >= limit)) {
          setFilter("all");
        }
        setSelectedId(created._id);
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["budgets"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["budgetById"] }),
      ]);

      setDuplicateOpen(false);
      toast.success(t("inspector.duplicated"));
    },
    onError: (error: unknown) => {
      const message =
        (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      if (message === "Budget for this month already exists") {
        void queryClient.invalidateQueries({ queryKey: ["budgets"] });
        toast.error(t("inspector.duplicateExists"));
        return;
      }
      toast.error(t("inspector.duplicateError"));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteBudget(id),
    onSuccess: async (_d, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["budgets"] }),
        queryClient.invalidateQueries({ queryKey: ["budget"] }),
        queryClient.invalidateQueries({ queryKey: ["budgetById"] }),
      ]);
      if (selectedId === id) setSelectedId(null);
      setDeleteOpen(false);
      toast.success(t("inspector.deleted"));
    },
    onError: () => toast.error(t("inspector.deleteError")),
  });

  function handleDelete() {
    if (!selectedId) return;
    setDeleteOpen(true);
  }

  if (isAuthLoading) {
    return (
      <Container>
        <p className="py-8 text-center">{tm("loading")}</p>
      </Container>
    );
  }

  if (!isAuth) {
    return (
      <Container>
        <p className="py-10 text-center">
          {tbg("signInRequired")}{" "}
          <button className="text-primary underline" onClick={() => setAuthOpen(true)}>
            {tb("signIn")}
          </button>
        </p>
        <AuthModal
          open={authOpen}
          onOpenChange={setAuthOpen}
          contextMessage={tbg("signInRequired")}
          redirectTo={`/${locale}/budgets`}
        />
      </Container>
    );
  }

  const filterOptions: { key: PeriodFilter; label: string }[] = [
    { key: "3m", label: t("filters.3m") },
    { key: "6m", label: t("filters.6m") },
    { key: "year", label: t("filters.year") },
    { key: "all", label: t("filters.all") },
  ];

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {t("eyebrow")}
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("subtitle", { count: monthlyBudgets.length })}
          </p>
        </div>
        <Button
          onClick={() => setModalOpen(true)}
          className="w-full self-start sm:w-auto sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          {t("newBudget")}
        </Button>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid w-full grid-cols-4 gap-1 rounded-full bg-muted/70 p-1">
          {filterOptions.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilter(opt.key)}
                className={cn(
                  "min-w-0 flex-1 whitespace-nowrap rounded-full px-1 py-2 text-center text-xs font-medium transition sm:px-4 sm:text-sm",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="p-0">
          {budgetsQuery.isPending ? (
            <div className="flex items-center justify-center py-12">
              <Loader loading size={80} />
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm text-muted-foreground">{t("table.empty")}</p>
              <Button className="mt-4" onClick={() => setModalOpen(true)}>
                <Plus className="h-4 w-4" />
                {t("newBudget")}
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <div className="grid grid-cols-[minmax(0,1.4fr)_1fr_1.2fr_1fr_1fr] gap-4 border-b border-border px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                  <div>{t("table.month")}</div>
                  <div className="text-center">{t("table.income")}</div>
                  <div className="text-center">{t("table.obligatoryAndGoal")}</div>
                  <div className="text-center">{t("table.freePool")}</div>
                  <div className="text-right">{t("table.dailyLimit")}</div>
                </div>
                <ul>
                  {visibleRows.map((item) => (
                    <BudgetRow
                      key={item._id}
                      item={item}
                      locale={locale}
                      selected={selectedId === item._id}
                      isCurrent={
                        parseMonth(item).year === nowYear &&
                        parseMonth(item).month === nowMonth
                      }
                      onSelect={() => setSelectedId(item._id)}
                      t={t}
                    />
                  ))}
                </ul>
              </div>

              <ul className="divide-y divide-border md:hidden">
                {visibleRows.map((item) => {
                  const { year, month } = parseMonth(item);
                  const isCurrent = year === nowYear && month === nowMonth;
                  const selected = selectedId === item._id;
                  const income = getIncome(item);
                  const obligatoryAndGoal = getObligatoryTotal(item) + (item.travel_goal ?? 0);
                  return (
                    <li key={item._id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(item._id)}
                        className={cn(
                          "w-full px-4 py-4 text-left transition",
                          selected ? "bg-primary/5" : "hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-base font-bold text-foreground">
                                {getMonthlyLabel(item, locale)}
                              </span>
                              {isCurrent && (
                                <Badge variant="success" className="px-2 py-0.5">
                                  {t("table.current")}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {t("table.daysInPeriod", { count: getDaysInPeriod(item) })}
                            </p>
                          </div>
                          <span className="text-sm font-semibold text-foreground">
                            {formatCurrency(item.daily_limit ?? 0)}
                            <span className="ml-1 text-xs font-normal text-muted-foreground">/ {t("table.dailyLimit").toLowerCase().includes("limit") ? "" : ""}</span>
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div className="rounded-lg bg-muted/50 px-3 py-2">
                            <p className="text-muted-foreground">{t("table.income")}</p>
                            <p className="mt-0.5 font-semibold text-foreground">{formatCurrency(income)}</p>
                          </div>
                          <div className="rounded-lg bg-muted/50 px-3 py-2">
                            <p className="text-muted-foreground">{t("table.freePool")}</p>
                            <p className="mt-0.5 font-semibold text-foreground">{formatCurrency(getFreePool(item))}</p>
                          </div>
                          <div className="col-span-2 rounded-lg bg-muted/50 px-3 py-2">
                            <p className="text-muted-foreground">{t("table.obligatoryAndGoal")}</p>
                            <p className="mt-0.5 font-semibold text-foreground">{formatCurrency(obligatoryAndGoal)}</p>
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {canLoadMore && (
                <div className="border-t border-border px-6 py-4 text-center">
                  <Button variant="outline" onClick={() => setVisibleCount((c) => c + 12)}>
                    {t("table.loadMore")}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <div className="mt-6">
        <BudgetInspector
          budget={detailQuery.data ?? filtered.find((b) => b._id === selectedId) ?? null}
          loading={detailQuery.isFetching && !detailQuery.data}
          locale={locale}
          isCurrent={
            !!selectedId &&
            (() => {
              const item = filtered.find((b) => b._id === selectedId);
              if (!item) return false;
              const { year, month } = parseMonth(item);
              return year === nowYear && month === nowMonth;
            })()
          }
          onEdit={() => {
            if (selectedId) setEditOpen(true);
          }}
          onDuplicate={() => {
            if (selectedId) setDuplicateOpen(true);
          }}
          onDelete={handleDelete}
          duplicating={duplicateMutation.isPending}
          deleting={deleteMutation.isPending}
        />
      </div>

      <CreateBudgetModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        preset="blank"
        savedTrips={tripsQuery.data ?? []}
      />

      <CreateBudgetModal
        open={editOpen}
        onOpenChange={setEditOpen}
        preset="blank"
        savedTrips={tripsQuery.data ?? []}
        mode="edit"
        budgetData={detailQuery.data ?? filtered.find((b) => b._id === selectedId) ?? null}
      />

      <DuplicateBudgetModal
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        source={detailQuery.data ?? filtered.find((b) => b._id === selectedId) ?? null}
        existingBudgets={monthlyBudgets}
        pending={duplicateMutation.isPending}
        onConfirm={({ sourceId, targetMonth, targetYear }) => {
          duplicateMutation.mutate({ id: sourceId, targetMonth, targetYear });
        }}
      />

      <DeleteBudgetDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        budget={detailQuery.data ?? filtered.find((b) => b._id === selectedId) ?? null}
        pending={deleteMutation.isPending}
        onConfirm={() => {
          if (!selectedId) return;
          deleteMutation.mutate(selectedId);
        }}
      />
    </main>
  );
}

function BudgetRow({
  item,
  locale,
  selected,
  isCurrent,
  onSelect,
  t,
}: {
  item: IBudgetUpdate;
  locale: string;
  selected: boolean;
  isCurrent: boolean;
  onSelect: () => void;
  t: ReturnType<typeof useTranslations>;
}) {
  const income = getIncome(item);
  const obligatoryAndGoal = getObligatoryTotal(item) + (item.travel_goal ?? 0);
  const freePool = getFreePool(item);
  const days = getDaysInPeriod(item);

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          "grid w-full grid-cols-[minmax(0,1.4fr)_1fr_1.2fr_1fr_1fr] items-center gap-4 border-b border-border px-6 py-4 text-left transition last:border-b-0",
          selected
            ? "bg-primary/5 shadow-[inset_4px_0_0_0_hsl(var(--primary))]"
            : "hover:bg-muted/40"
        )}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-lg font-bold text-foreground">
              {getMonthlyLabel(item, locale)}
            </span>
            {isCurrent && (
              <Badge variant="success" className="shrink-0 px-2 py-0.5">
                {t("table.current")}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {t("table.daysInPeriod", { count: days })}
          </p>
        </div>
        <div className="text-center text-sm font-medium text-foreground">
          {formatCurrency(income)}
        </div>
        <div className="text-center text-sm font-medium text-foreground">
          {formatCurrency(obligatoryAndGoal)}
        </div>
        <div className="text-center text-sm font-medium text-foreground">
          {formatCurrency(freePool)}
        </div>
        <div className="text-right text-sm font-semibold text-foreground">
          {formatCurrency(item.daily_limit ?? 0)}
        </div>
      </button>
    </li>
  );
}

function BudgetInspector({
  budget,
  loading,
  locale,
  isCurrent,
  onEdit,
  onDuplicate,
  onDelete,
  duplicating,
  deleting,
}: {
  budget: IBudgetUpdate | null;
  loading: boolean;
  locale: string;
  isCurrent: boolean;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  duplicating: boolean;
  deleting: boolean;
}) {
  const t = useTranslations("BudgetsPage");

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader loading size={64} />
        </CardContent>
      </Card>
    );
  }

  if (!budget) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          {t("inspector.noSelection")}
        </CardContent>
      </Card>
    );
  }

  const income = getIncome(budget);
  const obligatoryTotal = getObligatoryTotal(budget);
  const savings = budget.savings_goal ?? 0;
  const travel = budget.travel_goal ?? 0;
  const freePool = getFreePool(budget);
  const days = getDaysInPeriod(budget);
  const dailyLimit = budget.daily_limit ?? 0;
  const obligatoryItems = budget.obligatory_expenses ?? [];

  const segments = [
    { key: "obligatory", value: obligatoryTotal, color: "bg-[#D97745]", label: t("inspector.obligatory") },
    { key: "savings", value: savings, color: "bg-[#F2C94C]", label: t("inspector.savings") },
    { key: "travel", value: travel, color: "bg-[#7FB77E]", label: t("inspector.travelGoal") },
    { key: "free", value: freePool, color: "bg-primary", label: t("inspector.freePool") },
  ].filter((s) => s.value > 0);
  const totalForBar = segments.reduce((sum, s) => sum + s.value, 0);

  return (
    <Card className="p-0">
      <CardContent className="p-6 sm:p-8">
        <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {t("inspector.eyebrow")}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {getMonthlyLabel(budget, locale)}
              </h2>
              {isCurrent && <Badge variant="success">{t("table.current")}</Badge>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t("inspector.daysInPeriod", { count: days })}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-medium text-muted-foreground">
              {t("inspector.dailyLimitLabel")}
            </p>
            <p className="mt-1 text-3xl font-bold text-primary">
              {formatCurrency(dailyLimit)}
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MetricCard label={t("inspector.income")} value={income} />
          <MetricCard label={t("inspector.freePool")} value={freePool} />
          <MetricCard label={t("inspector.obligatory")} value={obligatoryTotal} valueClassName="text-[#D97745]" />
          <MetricCard label={t("inspector.travelGoal")} value={travel} valueClassName="text-primary" />
        </div>

        <div className="mt-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {t("inspector.distribution")}
          </p>
          <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full bg-muted">
            {totalForBar > 0 ? (
              segments.map((seg) => (
                <div
                  key={seg.key}
                  className={cn("h-full", seg.color)}
                  style={{ width: `${(seg.value / totalForBar) * 100}%` }}
                  title={`${seg.label}: ${formatCurrency(seg.value)}`}
                />
              ))
            ) : (
              <div className="h-full w-full bg-muted" />
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            {segments.map((seg) => (
              <span key={seg.key} className="inline-flex items-center gap-2">
                <span className={cn("h-2.5 w-2.5 rounded-full", seg.color)} />
                <span>{seg.label}</span>
                <span className="font-medium text-foreground">{formatCurrency(seg.value)}</span>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-8">
          <div className="flex items-center justify-between gap-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
              {t("inspector.obligatoryList")}
            </p>
            <span className="text-sm font-semibold text-foreground">
              {formatCurrency(obligatoryTotal)}
            </span>
          </div>
          {obligatoryItems.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {obligatoryItems.map((exp, idx) => (
                <span
                  key={`${exp.name}-${idx}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs text-foreground"
                >
                  <span>{exp.name}</span>
                  <span className="text-muted-foreground">·</span>
                  <span className="font-medium">{formatCurrency(exp.amount)}</span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">—</p>
          )}
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row">
          <Button onClick={onEdit}>
            <Pencil className="h-4 w-4" />
            {t("inspector.edit")}
          </Button>
          <Button variant="outline" onClick={onDuplicate} disabled={duplicating}>
            <Copy className="h-4 w-4" />
            {t("inspector.duplicate")}
          </Button>
          <Button
            variant="ghost"
            onClick={onDelete}
            disabled={deleting}
            className="text-red-600 hover:bg-red-50 hover:text-red-700 sm:ml-auto"
          >
            <Trash2 className="h-4 w-4" />
            {t("inspector.delete")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function MetricCard({
  label,
  value,
  valueClassName,
}: {
  label: string;
  value: number;
  valueClassName?: string;
}) {
  return (
    <div className="rounded-xl bg-muted/40 px-4 py-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={cn("mt-2 text-xl font-semibold text-foreground", valueClassName)}>
        {formatCurrency(value)}
      </p>
    </div>
  );
}
