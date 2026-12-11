"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  Check,
  Copy,
  FileText,
  Pencil,
  Save,
  Target,
} from "lucide-react";
import { Button } from "@/components/UI/button";
import type { CalculatorMode } from "./types";

interface ActionsPanelProps {
  mode: CalculatorMode;
  isSaving: boolean;
  onSave: () => void;
  onCopy: () => void;
  onStartEdit?: () => void;
  onCancel?: () => void;
  onSaveToGoal?: () => void;
  canEdit?: boolean;
  onMarkCompleted?: () => void;
  isMarkingCompleted?: boolean;
}

export function ActionsPanel({
  mode,
  isSaving,
  onSave,
  onCopy,
  onStartEdit,
  onCancel,
  onSaveToGoal,
  canEdit = true,
  onMarkCompleted,
  isMarkingCompleted = false,
}: ActionsPanelProps) {
  const t = useTranslations("TravelCalculator");
  const locale = useLocale();

  if (mode === "view") {
    return (
      <section className="mt-6 space-y-3 rounded-2xl border border-border bg-white p-6">
        {canEdit && (
          <Button onClick={onStartEdit} className="w-full">
            <Pencil className="h-4 w-4" />
            {t("editTrip")}
          </Button>
        )}
        {onMarkCompleted && (
          <Button
            variant="outline"
            onClick={onMarkCompleted}
            disabled={isMarkingCompleted}
            className="w-full"
          >
            <Check className="h-4 w-4" />
            {t("markCompleted")}
          </Button>
        )}
        <Link
          href={`/${locale}/travels`}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-border bg-transparent px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4" />
          {t("backToList")}
        </Link>
      </section>
    );
  }

  if (mode === "edit") {
    return (
      <section className="mt-6 space-y-3 rounded-2xl border border-border bg-white p-6">
        <Button onClick={onSave} disabled={isSaving} className="w-full">
          <Save className="h-4 w-4" />
          {t("saveChanges")}
        </Button>
        {onSaveToGoal && (
          <Button variant="outline" onClick={onSaveToGoal} className="w-full">
            <Target className="h-4 w-4" />
            {t("goalAction")}
          </Button>
        )}
        <Button variant="outline" onClick={onCancel} className="w-full">
          {t("cancel")}
        </Button>
      </section>
    );
  }

  return (
    <section className="mt-6 space-y-3 rounded-2xl border border-border bg-white p-6">
      <Button onClick={onSave} disabled={isSaving} className="w-full">
        <FileText className="h-4 w-4" />
        {t("saveTrip")}
      </Button>
      {onSaveToGoal && (
        <Button variant="outline" onClick={onSaveToGoal} className="w-full">
          <Target className="h-4 w-4" />
          {t("goalAction")}
        </Button>
      )}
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
