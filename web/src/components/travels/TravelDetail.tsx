"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { ArrowLeft, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuthContext } from "@/hooks/useAuthContext";
import { useTravelEvents } from "@/hooks/useTravelEvents";
import { getTravelById, updateTravelMeta } from "@/utils/api";
import type { ErrorResponse, ITravelCalculation } from "@/types/types";
import { formatParticipantsInline } from "@/modules/trip-budget/lib/participants";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import Container from "@/components/containers/Container";
import TravelCalculator from "@/components/travelCalculator/TravelCalculator";
import { LinkedTransactions } from "./LinkedTransactions";
import { ShareTravelDialog } from "./ShareTravelDialog";

interface TravelDetailProps {
  tripId: string;
}

interface StateMessageProps {
  title: string;
  description?: string;
}

function StateMessage({ title, description }: StateMessageProps) {
  const t = useTranslations("TravelDetail");
  const locale = useLocale();

  return (
    <Container>
      <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-border bg-white p-8 text-center">
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {description && (
          <p className="mt-3 text-sm text-muted-foreground">{description}</p>
        )}
        <Link
          href={`/${locale}/travels`}
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted sm:w-auto"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToList")}
        </Link>
      </div>
    </Container>
  );
}

export function TravelDetail({ tripId }: TravelDetailProps) {
  const t = useTranslations("TravelDetail");
  const queryClient = useQueryClient();
  const { isAuth, isLoading: isAuthLoading, userId } = useAuthContext();
  const [mode, setMode] = useState<"view" | "edit">("view");
  const [shareOpen, setShareOpen] = useState(false);

  const query = useQuery<ITravelCalculation, AxiosError<ErrorResponse>>({
    queryKey: ["travel", tripId],
    queryFn: () => getTravelById(tripId),
    enabled: isAuth && Boolean(tripId),
    retry: false,
  });

  useTravelEvents(
    tripId,
    isAuth && Boolean(query.data)
  );

  const markCompleted = useMutation({
    mutationFn: () => updateTravelMeta(tripId, { status: "completed" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["travel", tripId] });
      void queryClient.invalidateQueries({
        queryKey: ["calculations", userId],
      });
      void queryClient.invalidateQueries({ queryKey: ["travels"] });
      toast.success(t("statusUpdated"));
    },
    onError: () => {
      toast.error(t("statusError"));
    },
  });

  if (isAuthLoading || (isAuth && query.isPending)) {
    return <DashboardSkeleton />;
  }

  if (!isAuth) {
    return <StateMessage title={t("authRequired")} />;
  }

  if (query.isError || !query.data) {
    return (
      <StateMessage
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
      />
    );
  }

  const handleSaved = (updated: ITravelCalculation) => {
    queryClient.setQueryData(["travel", tripId], updated);
    void queryClient.invalidateQueries({ queryKey: ["travel", tripId] });
    void queryClient.invalidateQueries({
      queryKey: ["calculations", userId],
    });
    void queryClient.invalidateQueries({ queryKey: ["travels"] });
    setMode("view");
  };

  return (
    <Container>
      <TravelCalculator
        key={mode}
        mode={mode}
        initialData={query.data}
        tripId={tripId}
        onSaved={handleSaved}
        onStartEdit={() => setMode("edit")}
        onCancel={() => setMode("view")}
        onMarkCompleted={() => markCompleted.mutate()}
        isMarkingCompleted={markCompleted.isPending}
        onShare={() => setShareOpen(true)}
      />

      {query.data.participants && query.data.participants.length > 0 ? (
        <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>
            {formatParticipantsInline(query.data.participants)}
          </span>
        </div>
      ) : (
        <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Users className="h-4 w-4" />
          <span>
            {query.data.travelers ?? 0} {t("travelersValue", {
              count: query.data.travelers ?? 0,
            })}
          </span>
        </div>
      )}

      <LinkedTransactions tripId={tripId} />
      <ShareTravelDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        tripId={tripId}
        links={query.data.shared_links ?? []}
        onChanged={() => {
          void queryClient.invalidateQueries({
            queryKey: ["travel", tripId],
          });
        }}
      />
    </Container>
  );
}
