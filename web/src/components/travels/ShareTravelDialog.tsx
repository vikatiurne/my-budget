"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { Check, Copy, Link2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/UI/badge";
import { Button } from "@/components/UI/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Input } from "@/components/UI/input";
import { Select } from "@/components/UI/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/UI/sheet";
import {
  createTravelShareLink,
  revokeTravelShareLink,
} from "@/utils/api";
import type {
  ITravelSharedLink,
  TravelShareAccess,
} from "@/types/types";

interface ShareTravelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
  links: ITravelSharedLink[];
  onChanged: () => void;
}

const ACCESS_OPTIONS: TravelShareAccess[] = ["summary", "shared", "full"];

export function ShareTravelDialog({
  open,
  onOpenChange,
  tripId,
  links,
  onChanged,
}: ShareTravelDialogProps) {
  const t = useTranslations("ShareTravel");
  const locale = useLocale();
  const isMobile = useMediaQuery("(max-width: 767px)");
  const [access, setAccess] = useState<TravelShareAccess>("shared");
  const [expiry, setExpiry] = useState("7");
  const [createdLink, setCreatedLink] = useState<ITravelSharedLink | null>(
    null
  );
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      createTravelShareLink(tripId, {
        access,
        expires_in_days: expiry === "never" ? null : Number(expiry),
      }),
    onSuccess: (data) => {
      setCreatedLink(data.link);
      onChanged();
      void copyLink(data.link.token);
      toast.success(t("created"));
    },
    onError: () => {
      toast.error(t("createError"));
    },
  });

  const revokeMutation = useMutation({
    mutationFn: (token: string) => revokeTravelShareLink(tripId, token),
    onSuccess: (_, token) => {
      if (createdLink?.token === token) setCreatedLink(null);
      onChanged();
      toast.success(t("revoked"));
    },
    onError: () => {
      toast.error(t("revokeError"));
    },
  });

  const shareUrl = (token: string): string => {
    const path = `/${locale}/share/travel/${token}`;
    return typeof window === "undefined"
      ? path
      : `${window.location.origin}${path}`;
  };

  async function copyLink(token: string) {
    try {
      await navigator.clipboard.writeText(shareUrl(token));
      setCopiedToken(token);
      window.setTimeout(() => setCopiedToken(null), 2000);
    } catch {
      toast.error(t("copyError"));
    }
  }

  const now = Date.now();
  const activeLinks = links.filter(
    (link) =>
      !link.expires_at || new Date(link.expires_at).getTime() > now
  );
  const body = (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {t("accessLabel")}
        </p>
        <div className="space-y-2">
          {ACCESS_OPTIONS.map((option) => (
            <label
              key={option}
              className={cn(
                "flex cursor-pointer gap-3 rounded-2xl border p-3 transition",
                access === option
                  ? "border-primary bg-primary/5"
                  : "border-border bg-white hover:bg-muted/40"
              )}
            >
              <input
                type="radio"
                name="travel-share-access"
                value={option}
                checked={access === option}
                onChange={() => setAccess(option)}
                className="mt-1 h-4 w-4 shrink-0 accent-[var(--primary)]"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {t(`access.${option}.title`)}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  {t(`access.${option}.description`)}
                </p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("expiryLabel")}
          </span>
          <Select
            value={expiry}
            onChange={(event) => setExpiry(event.target.value)}
            className="mt-2"
          >
            <option value="1">{t("expiry.1")}</option>
            <option value="7">{t("expiry.7")}</option>
            <option value="30">{t("expiry.30")}</option>
            <option value="never">{t("expiry.never")}</option>
          </Select>
        </label>

        <Button
          type="button"
          className="w-full"
          disabled={createMutation.isPending}
          onClick={() => createMutation.mutate()}
        >
          <Link2 className="h-4 w-4" />
          {createMutation.isPending ? t("creating") : t("create")}
        </Button>
      </div>

      {createdLink && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            {t("newLink")}
          </p>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <Input
              readOnly
              value={shareUrl(createdLink.token)}
              aria-label={t("newLink")}
              className="h-10 bg-white"
            />
            <Button
              type="button"
              variant="outline"
              className="h-10 shrink-0"
              onClick={() => void copyLink(createdLink.token)}
            >
              {copiedToken === createdLink.token ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedToken === createdLink.token ? t("copied") : t("copy")}
            </Button>
          </div>
        </div>
      )}

      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {t("activeTitle")}
          </p>
          <Badge variant="muted">{activeLinks.length}</Badge>
        </div>
        <div className="mt-2 space-y-1.5">
          {activeLinks.length === 0 ? (
            <p className="rounded-xl border border-border p-3 text-sm text-muted-foreground">
              {t("activeEmpty")}
            </p>
          ) : (
            activeLinks.map((link) => (
              <div
                key={link.token}
                className="flex items-center justify-between gap-2 rounded-xl border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {t(`access.${link.access}.title`)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {link.expires_at
                      ? t("expiresAt", {
                          date: new Intl.DateTimeFormat(locale, {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          }).format(new Date(link.expires_at)),
                        })
                      : t("expiresNever")}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label={t("copy")}
                    onClick={() => void copyLink(link.token)}
                  >
                    {copiedToken === link.token ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={t("revoke")}
                    disabled={revokeMutation.isPending}
                    onClick={() => revokeMutation.mutate(link.token)}
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          closeLabel={t("close")}
          overlayLabel={t("close")}
          className="max-h-[88vh] overflow-y-auto rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>{t("title")}</SheetTitle>
          </SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto" maxWidth="max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="text-xl">{t("title")}</DialogTitle>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
