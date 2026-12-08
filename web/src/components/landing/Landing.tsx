"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/UI/button";
import { AuthModal } from "@/components/auth/AuthModal";
import CalculatorTeaser from "./CalculatorTeaser";
import Benefits from "./Benefits";
import Footer from "./Footer";
import { useAppTranslation } from "@/hooks/useAppTranslation";

const rhythmBars = [38, 60, 46, 78, 54, 88, 44, 64, 94, 58, 72, 50, 68, 40];

function LockedDashboardPreview({ onUnlock }: { onUnlock: () => void }) {
  const t = useTranslations("Landing");

  const progress = 0.72;
  const radius = 78;
  const circumference = Math.PI * radius;
  const dash = circumference * progress;

  return (
    <div className="overflow-hidden rounded-[32px] border border-border bg-white p-4 shadow-[0_24px_70px_rgba(31,77,63,0.14)] sm:p-6">
      <div className="mb-4">
        <button
          type="button"
          onClick={onUnlock}
          className="inline-flex items-center justify-center rounded-full bg-muted px-4 py-1.5 text-sm font-medium text-foreground transition hover:bg-muted/70 w-auto"
        >
          {t("lockedBadge")}
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/5" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-white/5" />

          <div className="relative">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.12em]">
              <span className="h-2 w-2 rounded-full bg-[#F5C542]" />
              {t("dailyLimitLabel")}
            </div>

            <div className="mt-8 flex flex-col items-center gap-6 sm:flex-row sm:items-end">
              <div className="relative flex h-[150px] w-[260px] items-end justify-center">
                <svg viewBox="0 0 200 120" className="absolute inset-0 h-full w-full" aria-hidden="true">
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
                    strokeDasharray={`${dash} ${circumference}`}
                  />
                </svg>
                <div className="relative pb-1 text-center">
                  <div className="flex items-end justify-center gap-2 blur-[6px] select-none">
                    <span className="text-5xl font-bold leading-none tracking-tight sm:text-6xl">1 420</span>
                    <span className="mb-1 text-2xl font-semibold">₴</span>
                  </div>
                  <p className="mt-2 text-base text-white/70">{t("dailyLimitPerDay")}</p>
                </div>
              </div>

              <div className="pb-2 text-center sm:text-left">
                <p className="text-sm text-white/70">{t("freePool")}:</p>
                <p className="mt-1 text-2xl font-semibold blur-[6px] select-none">8 240 ₴</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-foreground">{t("spendingRhythm")}</h3>
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
              14
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end gap-1.5">
            {rhythmBars.map((value, index) => (
              <div
                key={index}
                className={`flex-1 rounded-t-md ${value >= 90 ? "bg-accent" : "bg-primary"}`}
                style={{ height: `${value}%` }}
              />
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-border pt-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-primary" />
              <span>{t("inLimit")}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />
              <span>{t("overLimit")}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const locale = useLocale();
  const t = useTranslations("Landing");
  const { ta } = useAppTranslation();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6 sm:py-14">
      <section className="mx-auto flex max-w-4xl flex-col items-center text-center">

        <h1 className="mt-6 text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
          {t("title")}
        </h1>

        <p className="mt-5 max-w-3xl text-lg text-muted-foreground">{t("subtitle")}</p>

        <div className="mt-8 flex justify-center w-full max-w-sm flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:items-center">
          <Link
            href={`/${locale}/calculator`}
            className="inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 sm:w-auto"
          >
            {t("tryCalculator")}
          </Link>
          <Button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="h-11 w-full px-5 bg-muted! text-primary! hover:bg-muted/90 sm:w-auto"
          >
            {t("viewDashboard")}
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-2 text-xs text-muted-foreground">
          <span>● {t("markerNoAccount")}</span>
          <span>● {t("markerCurrencies")}</span>
          <span>● {t("markerSave")}</span>
        </div>
      </section>

      <CalculatorTeaser />

      <section className="mt-12 sm:mt-16">
        <LockedDashboardPreview onUnlock={() => setAuthOpen(true)} />
      </section>

      <Benefits />

      <Footer />

      <AuthModal
        open={authOpen}
        onOpenChange={setAuthOpen}
        contextMessage={ta("monthlyBudgetAuthMessage")}
      />
    </main>
  );
}
