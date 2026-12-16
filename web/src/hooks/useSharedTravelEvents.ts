"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function useSharedTravelEvents(
  token: string,
  enabled: boolean
): boolean {
  const queryClient = useQueryClient();
  const t = useTranslations("PublicShare");
  const [revoked, setRevoked] = useState(false);

  useEffect(() => {
    if (!enabled || !token) return;

    let source: EventSource | null = null;
    let retryTimer: number | undefined;
    let pollTimer: number | undefined;
    let closed = false;

    const invalidate = () => {
      void queryClient.invalidateQueries({
        queryKey: ["shared-travel", token],
      });
    };

    const stopPolling = () => {
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = undefined;
    };

    pollTimer = window.setInterval(invalidate, 30000);

    const connect = () => {
      source = new EventSource(
        `/api/share/travel/${encodeURIComponent(token)}/events`,
        { withCredentials: true }
      );

      source.addEventListener("travel_updated", () => {
        invalidate();
        toast.info(t("ownerUpdated"), { duration: 5000 });
      });

      source.addEventListener("expenses_changed", () => {
        invalidate();
        toast.info(t("ownerExpensesChanged"), { duration: 5000 });
      });

      source.addEventListener("share_revoked", () => {
        closed = true;
        stopPolling();
        if (retryTimer) window.clearTimeout(retryTimer);
        source?.close();
        setRevoked(true);
      });

      source.onerror = () => {
        if (closed) return;
        if (source?.readyState === EventSource.CLOSED) {
          source.close();
          retryTimer = window.setTimeout(connect, 5000);
        }
      };
    };

    connect();

    return () => {
      closed = true;
      stopPolling();
      if (retryTimer) window.clearTimeout(retryTimer);
      source?.close();
    };
  }, [enabled, token, queryClient, t]);

  return revoked;
}
