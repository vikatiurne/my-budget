"use client";

import { useTranslations } from "next-intl";
import { Copy, FileText } from "lucide-react";
import { Button } from "@/components/UI/button";

interface ActionsPanelProps {
  isSaving: boolean;
  onSave: () => void;
  onCopy: () => void;
}

export function ActionsPanel({ isSaving, onSave, onCopy }: ActionsPanelProps) {
  const t = useTranslations("TravelCalculator");

  return (
    <section className="mt-6 space-y-3 rounded-2xl border border-border bg-white p-6">
      <Button onClick={onSave} disabled={isSaving} className="w-full">
        <FileText className="h-4 w-4" />
        {t("saveTrip")}
      </Button>
      <Button variant="outline" onClick={onCopy} className="w-full">
        <Copy className="h-4 w-4" />
        {t("copyEstimate")}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        {t("guestSaveHint")}
      </p>
    </section>
  );
}
