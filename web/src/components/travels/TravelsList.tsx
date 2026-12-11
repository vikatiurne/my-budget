"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plane, Plus, Scale, X } from "lucide-react";
import { useTripsQuery } from "@/hooks/useTripsQuery";
import { useAuthContext } from "@/hooks/useAuthContext";
import { deleteTravelCost, updateTravelMeta } from "@/utils/api";
import { cn } from "@/lib/utils";
import Container from "@/components/containers/Container";
import Loader from "@/components/UI/Loader";
import { Button } from "@/components/UI/button";
import { AuthModal } from "@/components/auth/AuthModal";
import { ComparePanel } from "./list/ComparePanel";
import { TravelCard } from "./list/TravelCard";
import { SortSelect } from "./list/SortSelect";
import {
  sortTrips,
  type SortOption,
  type StatusFilter,
} from "./list/travelsListUtils";
import type { TravelStatus } from "@/types/types";

const PAGE_SIZE = 6;

export function TravelsList() {
  const { isAuth, isLoading: isAuthLoading, userId } = useAuthContext();
  const query = useTripsQuery();
  const { data, isPending, isError } = query;
  const locale = useLocale();
  const queryClient = useQueryClient();
  const t = useTranslations("Travels");
  const ts = useTranslations("Travels.status");
  const ta = useTranslations("Auth");
  const [authOpen, setAuthOpen] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("dateDesc");
  const [page, setPage] = useState(1);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTravelCost(id),
    onSuccess: () => {
      toast.success(t("deleted"));
      void queryClient.invalidateQueries({
        queryKey: ["calculations", userId],
      });
    },
    onError: () => {
      toast.error(t("deleteError"));
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TravelStatus }) =>
      updateTravelMeta(id, { status }),
    onSuccess: () => {
      toast.success(t("statusUpdated"));
      void queryClient.invalidateQueries({
        queryKey: ["calculations", userId],
      });
    },
    onError: () => {
      toast.error(t("statusError"));
    },
  });

  const trips = useMemo(() => data ?? [], [data]);
  const filteredTrips = useMemo(
    () =>
      trips.filter((trip) => {
        const status = trip.status ?? "dream";
        return filter === "all" || status === filter;
      }),
    [filter, trips]
  );
  const sortedTrips = useMemo(
    () => sortTrips(filteredTrips, sort),
    [filteredTrips, sort]
  );
  const totalPages = Math.max(1, Math.ceil(sortedTrips.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageTrips = useMemo(
    () =>
      sortedTrips.slice(
        (currentPage - 1) * PAGE_SIZE,
        currentPage * PAGE_SIZE
      ),
    [currentPage, sortedTrips]
  );

  useEffect(() => {
    setPage(1);
  }, [filter, sort]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    setCompareOpen(compareIds.length === 2);
  }, [compareIds.length]);

  const counts = useMemo<Record<StatusFilter, number>>(() => {
    const base: Record<StatusFilter, number> = {
      all: trips.length,
      dream: 0,
      planned: 0,
      completed: 0,
    };
    for (const trip of trips) {
      base[trip.status ?? "dream"] += 1;
    }
    return base;
  }, [trips]);

  const filterOptions: { value: StatusFilter; label: string; count: number }[] =
    [
      { value: "all", label: t("filters.all"), count: counts.all },
      { value: "dream", label: ts("dream"), count: counts.dream },
      { value: "planned", label: ts("planned"), count: counts.planned },
      {
        value: "completed",
        label: ts("completed"),
        count: counts.completed,
      },
    ];
  const sortOptions: { value: SortOption; label: string }[] = [
    { value: "dateDesc", label: t("sort.dateDesc") },
    { value: "dateAsc", label: t("sort.dateAsc") },
    { value: "amountDesc", label: t("sort.amountDesc") },
    { value: "amountAsc", label: t("sort.amountAsc") },
  ];

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) {
        toast.error(t("compare.limit"));
        return prev;
      }
      return [...prev, id];
    });
  }

  if (isAuthLoading) {
    return (
      <Container>
        <p className="py-8 text-center">{t("loading")}</p>
      </Container>
    );
  }

  if (!isAuth) {
    return (
      <Container>
        <p className="py-8 text-center">
          {ta("signInRequired")}{" "}
          <button
            className="text-teal-700 underline"
            onClick={() => setAuthOpen(true)}
          >
            {t("signIn")}
          </button>
        </p>
        <AuthModal
          open={authOpen}
          onOpenChange={setAuthOpen}
          contextMessage={ta("saveDataAuthMessage")}
          redirectTo={`/${locale}/travels`}
        />
      </Container>
    );
  }

  if (isPending) {
    return (
      <Container>
        <p className="py-4 text-center">{t("loading")}</p>
        <Loader loading={isPending} size={150} />
      </Container>
    );
  }

  const compareTrips = trips.filter((trip) => compareIds.includes(trip._id));

  return (
    <Container>
      <main className="py-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {t("eyebrow")}
            </p>
            <h1 className="mt-1 text-3xl font-bold text-foreground">
              {t("title")}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("subtitle", { count: trips.length })}
            </p>
          </div>
          <Link
            href={`/${locale}/calculator`}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            {t("newTrip")}
          </Link>
        </header>

        <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1">
            {filterOptions.map((option) => {
              const active = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    "inline-flex shrink-0 items-center rounded-full px-3.5 py-2 text-sm font-medium transition",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                  )}
                >
                  {option.label}
                  <span
                    className={cn(
                      "ml-1 text-xs",
                      active
                        ? "text-primary-foreground/75"
                        : "text-muted-foreground/80"
                    )}
                  >
                    ({option.count})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
            {compareIds.length === 2 && (
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => setCompareOpen(true)}
              >
                <Scale className="h-4 w-4" />
                {t("compare.add")}
              </Button>
            )}
            {compareIds.length > 0 && (
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="inline-flex items-center gap-1.5 self-start text-xs font-medium text-muted-foreground transition hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
                {t("compare.clear")}
              </button>
            )}
            <SortSelect
              value={sort}
              onChange={setSort}
              options={sortOptions}
              ariaLabel={t("sort.label")}
              className="w-full sm:w-56"
            />
          </div>
        </div>

        {compareTrips.length === 2 && (
          <ComparePanel
            trips={compareTrips}
            locale={locale}
            open={compareOpen}
            onOpenChange={setCompareOpen}
            onClear={() => {
              setCompareIds([]);
              setCompareOpen(false);
            }}
          />
        )}

        {isError ? (
          <p className="text-center text-red-700">{t("loadError")}</p>
        ) : trips.length === 0 ? (
          <div className="mx-auto mt-6 max-w-3xl rounded-3xl border border-dashed border-border bg-white p-10 text-center">
            <Plane className="mx-auto h-10 w-10 text-primary" />
            <p className="mt-3 text-gray-600">{t("empty")}</p>
            <Link
              href={`/${locale}/calculator`}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              {t("newTrip")}
            </Link>
          </div>
        ) : filteredTrips.length === 0 ? (
          <div className="mx-auto mt-6 max-w-3xl rounded-3xl border border-dashed border-border bg-white p-10 text-center">
            <Plane className="mx-auto h-10 w-10 text-primary" />
            <p className="mt-3 text-gray-600">{t("emptyFilter")}</p>
            <Link
              href={`/${locale}/calculator`}
              className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              <Plus className="h-4 w-4" />
              {t("newTrip")}
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pageTrips.map((trip) => (
                <TravelCard
                  key={trip._id}
                  trip={trip}
                  locale={locale}
                  isCompared={compareIds.includes(trip._id)}
                  isStatusPending={statusMutation.isPending}
                  isDeletePending={deleteMutation.isPending}
                  onToggleCompare={toggleCompare}
                  onStatusChange={(id, status) =>
                    statusMutation.mutate({ id, status })
                  }
                  onDelete={deleteMutation.mutate}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="mt-6 flex flex-wrap items-center justify-center gap-2"
                aria-label={t("pagination.pageInfo", {
                  page: currentPage,
                  total: totalPages,
                })}
              >
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === 1}
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                >
                  {t("pagination.prev")}
                </Button>
                {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                  (pageNumber) => (
                    <button
                      key={pageNumber}
                      type="button"
                      aria-current={
                        pageNumber === currentPage ? "page" : undefined
                      }
                      onClick={() => setPage(pageNumber)}
                      className={cn(
                        "inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-3 text-sm font-medium transition",
                        pageNumber === currentPage
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:bg-muted/80"
                      )}
                    >
                      {pageNumber}
                    </button>
                  )
                )}
                <Button
                  variant="outline"
                  size="sm"
                  disabled={currentPage === totalPages}
                  onClick={() =>
                    setPage((prev) => Math.min(totalPages, prev + 1))
                  }
                >
                  {t("pagination.next")}
                </Button>
              </nav>
            )}
          </>
        )}
      </main>
    </Container>
  );
}
