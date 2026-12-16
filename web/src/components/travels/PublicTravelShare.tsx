"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { Eye, EyeOff, Globe2, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import Container from "@/components/containers/Container";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { Badge } from "@/components/UI/badge";
import { Button } from "@/components/UI/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { CATEGORIES, type CategoryKey } from "@/components/travelCalculator/categories";
import {
  DEFAULT_RATES,
  convert,
  type Rates,
} from "@/components/travelCalculator/currency";
import { getExpenseTotal } from "@/components/travelCalculator/helpers";
import { SummaryPanel } from "@/components/travelCalculator/SummaryPanel";
import { TravelExpenseEditor } from "@/components/travel/TravelExpenseEditor";
import {
  toCurrency,
  toExpense,
} from "@/components/travelCalculator/tripData";
import type { ActiveCategory } from "@/components/travelCalculator/types";
import {
  fetchNbuRates,
  loadStoredRates,
  mergeRates,
  storeRates,
} from "@/components/calculator/rates";
import { useSharedTravelEvents } from "@/hooks/useSharedTravelEvents";
import { useTravelShareGuest } from "@/hooks/useTravelShareGuest";
import { getSharedTravel, publishSharedExpenses } from "@/utils/api";
import type { ErrorResponse, ISharedTravel } from "@/types/types";
import { LinkedTransactionsList } from "./LinkedTransactionsList";

interface PublicTravelShareProps {
  token: string;
}

function RevokedDialog({ open }: { open: boolean }) {
  const t = useTranslations("PublicShare");
  const locale = useLocale();
  const router = useRouter();
  const goHome = () => router.push(`/${locale}`);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) goHome();
      }}
    >
      <DialogContent maxWidth="max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("revokedTitle")}</DialogTitle>
          <DialogDescription>{t("revokedDescription")}</DialogDescription>
        </DialogHeader>
        <Button onClick={goHome} className="mt-2 w-full">
          {t("goHome")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}

export function PublicTravelShare({ token }: PublicTravelShareProps) {
  const t = useTranslations("PublicShare");
  const ts = useTranslations("ShareTravel");
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { guestId, ready: guestReady } = useTravelShareGuest();
  const [rates, setRates] = useState<Rates>(DEFAULT_RATES);

  const queryKey = useMemo(
    () => ["shared-travel", token, guestId],
    [guestId, token]
  );

  const query = useQuery<ISharedTravel, AxiosError<ErrorResponse>>({
    queryKey,
    queryFn: () => getSharedTravel(token, guestId),
    enabled: guestReady,
    retry: false,
  });

  const revoked = useSharedTravelEvents(
    token,
    guestReady && Boolean(query.data)
  );

  const visibilityMutation = useMutation({
    mutationFn: (published: boolean) =>
      publishSharedExpenses(token, guestId, published),
    onSuccess: (travel, published) => {
      queryClient.setQueryData(queryKey, travel);
      toast.success(published ? t("publishedToast") : t("hiddenToast"));
    },
    onError: () => toast.error(t("publishError")),
  });

  useEffect(() => {
    const stored = loadStoredRates();
    if (stored) {
      setRates(stored);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const remote = await fetchNbuRates();
        if (cancelled) return;
        const next = mergeRates(remote);
        setRates(next);
        storeRates(next);
      } catch {
        // keep default rates when NBU is unavailable
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const data = query.data;
  const tripDays = Math.max(1, data?.days ?? 1);
  const displayCurrency = toCurrency(data?.currency);

  const expenses = useMemo(
    () => (data?.expenses ?? []).map(toExpense),
    [data?.expenses]
  );

  const categoryTotalsUAH = useMemo(() => {
    const totals = CATEGORIES.reduce(
      (acc, item) => {
        acc[item.key] = 0;
        return acc;
      },
      {} as Record<CategoryKey, number>
    );
    for (const expense of expenses) {
      totals[expense.category] += convert(
        getExpenseTotal(expense, tripDays),
        expense.currency,
        "UAH",
        rates
      );
    }
    return totals;
  }, [expenses, tripDays, rates]);

  const totalUAH = useMemo(
    () => Object.values(categoryTotalsUAH).reduce((sum, value) => sum + value, 0),
    [categoryTotalsUAH]
  );

  const splitTotalsUAH = useMemo(() => {
    let shared = 0;
    let individual = 0;
    for (const expense of expenses) {
      const value = convert(
        getExpenseTotal(expense, tripDays),
        expense.currency,
        "UAH",
        rates
      );
      if (expense.splitType === "individual") {
        individual += value;
      } else {
        shared += value;
      }
    }
    return { shared, individual };
  }, [expenses, tripDays, rates]);

  const travelers = Math.max(1, data?.travelers ?? 1);
  const perPersonUAH =
    splitTotalsUAH.shared / travelers + splitTotalsUAH.individual;
  const total = convert(totalUAH, "UAH", displayCurrency, rates);
  const sharedTotal = convert(splitTotalsUAH.shared, "UAH", displayCurrency, rates);
  const individualTotal = convert(
    splitTotalsUAH.individual,
    "UAH",
    displayCurrency,
    rates
  );
  const perPerson = convert(perPersonUAH, "UAH", displayCurrency, rates);
  const perDay = tripDays > 0 ? convert(totalUAH / tripDays, "UAH", displayCurrency, rates) : 0;
  const perPersonPerDay =
    tripDays > 0
      ? convert(perPersonUAH / tripDays, "UAH", displayCurrency, rates)
      : 0;

  const activeCategories = useMemo<ActiveCategory[]>(
    () =>
      CATEGORIES.map((item) => {
        const amountUAH = categoryTotalsUAH[item.key];
        const share = totalUAH > 0 ? (amountUAH / totalUAH) * 100 : 0;
        return {
          ...item,
          amount: convert(amountUAH, "UAH", displayCurrency, rates),
          share,
        };
      })
        .filter((item) => item.amount > 0)
        .sort((a, b) => b.amount - a.amount),
    [categoryTotalsUAH, totalUAH, displayCurrency, rates]
  );

  if (!guestReady || query.isPending) return <DashboardSkeleton />;

  if (query.isError || !data) {
    return (
      <Container>
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-border bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <LockKeyhole className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-foreground">
            {t("invalidTitle")}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("invalidDescription")}
          </p>
          <Link
            href={`/${locale}`}
            className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl border border-border px-5 text-sm font-semibold text-foreground transition hover:bg-muted sm:w-auto"
          >
            {t("goHome")}
          </Link>
        </div>
        <RevokedDialog open={revoked} />
      </Container>
    );
  }

  const canAdd = data.access !== "summary";
  const isSummary = data.access === "summary";
  const canManageVisibility =
    !isSummary &&
    (data.has_unpublished_changes || data.has_published_changes);

  return (
    <Container>
      <div className="mx-auto w-full max-w-[1200px] py-6">
        <section>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Globe2 className="h-4 w-4" />
            {t("eyebrow")}
            <Badge variant={isSummary ? "muted" : "success"}>
              {ts(`access.${data.access}.title`)}
            </Badge>
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {data.title}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("meta", {
              days: data.days ?? 1,
              travelers: data.travelers ?? 1,
            })}
          </p>
        </section>

        <div className="mt-6">
          <SummaryPanel
            tripTitle={data.title}
            travelers={travelers}
            days={tripDays}
            total={total}
            sharedTotal={sharedTotal}
            individualTotal={individualTotal}
            perPerson={perPerson}
            perDay={perDay}
            perPersonPerDay={perPersonPerDay}
            displayCurrency={displayCurrency}
            activeCategories={activeCategories}
            activeCount={activeCategories.length}
          />
        </div>

        {canManageVisibility && (
          <section className="mt-6 flex flex-col gap-3 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              {data.has_unpublished_changes
                ? t("publishHint")
                : t("publishedHint")}
            </p>
            <Button
              variant={data.has_unpublished_changes ? "default" : "outline"}
              onClick={() =>
                visibilityMutation.mutate(data.has_unpublished_changes)
              }
              disabled={visibilityMutation.isPending}
              className="sm:shrink-0"
            >
              {data.has_unpublished_changes ? (
                <Eye className="h-4 w-4" />
              ) : (
                <EyeOff className="h-4 w-4" />
              )}
              {data.has_unpublished_changes
                ? t("publishChanges")
                : t("hideChanges")}
            </Button>
          </section>
        )}

        <TravelExpenseEditor
          expenses={expenses}
          onAddExpense={() => undefined}
          onUpdateExpense={() => undefined}
          onDeleteExpense={() => undefined}
          mode="create"
          shareToken={token}
          readOnly={!canAdd}
          days={tripDays}
          displayCurrency={displayCurrency}
          rates={rates}
        />

        {data.access === "full" && (
          <LinkedTransactionsList
            expenses={data.linked_transactions ?? []}
          />
        )}
      </div>
      <RevokedDialog open={revoked} />
    </Container>
  );
}
