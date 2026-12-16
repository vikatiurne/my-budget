"use client";

import { useTranslations } from "next-intl";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/UI/button";
import { Card, CardContent } from "@/components/UI/card";

interface ErrorStateProps {
  message?: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  const t = useTranslations("Dashboard.error");

  return (
    <main className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6">
      <Card className="border-[#E8D7D2] bg-white">
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FBEAE6] text-accent">
            <AlertCircle className="h-7 w-7" />
          </div>
          <h2 className="mt-5 text-2xl font-bold text-foreground">
            {t("title")}
          </h2>
          <p className="mt-2 max-w-md text-sm text-muted-foreground">
            {message || t("description")}
          </p>
          <Button onClick={onRetry} className="mt-6 w-full sm:w-auto">
            {t("retry")}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
