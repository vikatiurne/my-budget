"use client";

import { useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface ExpenseAddedEvent {
  expenseId: string;
  title: string;
  amount: number;
  currency: string;
  guestName: string;
  timestamp: string;
}

interface GuestActionEvent {
  travelId?: string;
  guestName: string;
  timestamp: string;
}

function parseExpenseAdded(data: string): ExpenseAddedEvent | null {
  try {
    const parsed = JSON.parse(data) as Partial<ExpenseAddedEvent>;
    if (
      typeof parsed.expenseId !== "string" ||
      typeof parsed.title !== "string" ||
      typeof parsed.amount !== "number" ||
      typeof parsed.guestName !== "string"
    ) {
      return null;
    }
    return {
      expenseId: parsed.expenseId,
      title: parsed.title,
      amount: parsed.amount,
      currency: typeof parsed.currency === "string" ? parsed.currency : "UAH",
      guestName: parsed.guestName,
      timestamp:
        typeof parsed.timestamp === "string"
          ? parsed.timestamp
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function parseGuestAction(data: string): GuestActionEvent | null {
  try {
    const parsed = JSON.parse(data) as Partial<GuestActionEvent>;
    if (typeof parsed.guestName !== "string") return null;
    return {
      travelId:
        typeof parsed.travelId === "string" ? parsed.travelId : undefined,
      guestName: parsed.guestName,
      timestamp:
        typeof parsed.timestamp === "string"
          ? parsed.timestamp
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function formatAmount(
  amount: number,
  currency: string,
  locale: string
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
}

export function useTravelEvents(travelId: string, enabled: boolean): void {
  const queryClient = useQueryClient();
  const locale = useLocale();
  const t = useTranslations("TravelDetail");

  useEffect(() => {
    if (!enabled || !travelId) return;

    let source: EventSource | null = null;
    let retryTimer: number | undefined;
    let closed = false;

    const invalidate = () => {
      void queryClient.invalidateQueries({ queryKey: ["travel", travelId] });
      void queryClient.invalidateQueries({ queryKey: ["calculations"] });
    };

    const pollTimer = window.setInterval(invalidate, 30000);

    const connect = () => {
      source = new EventSource(`/api/travels/${travelId}/events`, {
        withCredentials: true,
      });

      source.addEventListener("expense_added", (event) => {
        const payload = parseExpenseAdded((event as MessageEvent).data);
        if (!payload) {
          invalidate();
          return;
        }
        invalidate();
        toast.info(
          t("guestAdded", {
            name: payload.guestName,
            title: payload.title,
            amount: formatAmount(
              payload.amount,
              payload.currency,
              locale
            ),
          }),
          { duration: 5000 }
        );
      });

      source.addEventListener("expense_deleted", () => {
        invalidate();
      });

      source.addEventListener("draft_published", (event) => {
        const payload = parseGuestAction((event as MessageEvent).data);
        invalidate();
        toast.info(
          t("guestPublished", { name: payload?.guestName ?? "Гість" }),
          { duration: 5000 }
        );
      });

      source.addEventListener("draft_hidden", (event) => {
        const payload = parseGuestAction((event as MessageEvent).data);
        invalidate();
        toast.info(
          t("guestHidden", { name: payload?.guestName ?? "Гість" }),
          { duration: 5000 }
        );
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
      window.clearInterval(pollTimer);
      if (retryTimer) window.clearTimeout(retryTimer);
      source?.close();
    };
  }, [enabled, travelId, queryClient, locale, t]);
}
