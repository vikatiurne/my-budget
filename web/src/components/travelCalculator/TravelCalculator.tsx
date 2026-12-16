"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { AuthModal } from "@/components/auth/AuthModal";
import { Button } from "@/components/UI/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { TravelExpenseEditor } from "@/components/travel/TravelExpenseEditor";
import { TravelGoalDialog } from "@/components/travels/TravelGoalDialog";
import { useAppTranslation } from "@/hooks/useAppTranslation";
import { useAuthContext } from "@/hooks/useAuthContext";
import type { ICalculationInfo, ITravelCalculation } from "@/types/types";
import { ActionsPanel } from "./ActionsPanel";
import { ParameterPanel } from "./ParameterPanel";
import { SummaryPanel } from "./SummaryPanel";
import type { CalculatorMode } from "./types";
import { useTravelCalculator } from "./useTravelCalculator";

interface TravelCalculatorProps {
  mode?: CalculatorMode;
  initialData?: ITravelCalculation | null;
  tripId?: string;
  onSaved?: (trip: ITravelCalculation) => void;
  onStartEdit?: () => void;
  onCancel?: () => void;
  onMarkCompleted?: () => void;
  isMarkingCompleted?: boolean;
  onShare?: () => void;
}

export default function TravelCalculator({
  mode = "create",
  initialData,
  tripId,
  onSaved,
  onStartEdit,
  onCancel,
  onMarkCompleted,
  isMarkingCompleted,
  onShare,
}: TravelCalculatorProps) {
  const calc = useTravelCalculator({ mode, initialData, tripId, onSaved });
  const { ta } = useAppTranslation();
  const t = useTranslations("TravelCalculator");
  const locale = useLocale();
  const router = useRouter();
  const { isAuth, userId } = useAuthContext();
  const [goalOpen, setGoalOpen] = useState(false);
  const isView = mode === "view";
  const isCreate = mode === "create";

  const goalTrip: ICalculationInfo = {
    _id: initialData?._id ?? "",
    title: calc.tripTitle.trim() || t("untitledTrip"),
    travelers: calc.travelers,
    days: calc.days,
    total: Math.round(calc.perPersonUAH),
    personal_total: Math.round(calc.perPersonUAH),
    total_amount: Math.round(calc.total),
    status: initialData?.status,
    planned_month: initialData?.planned_month,
  };

  function handleOpenGoal() {
    if (!isAuth) {
      calc.setAuthOpen(true);
      return;
    }
    setGoalOpen(true);
  }

  function handleGoalCompleted() {
    router.push(`/${locale}/travels`);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] py-6">
      <ParameterPanel
        tripTitle={calc.tripTitle}
        onTripTitleChange={calc.setTripTitle}
        days={calc.days}
        onDaysChange={calc.setDays}
        travelers={calc.travelers}
        onTravelersChange={calc.setTravelers}
        displayCurrency={calc.displayCurrency}
        onDisplayCurrencyChange={calc.setDisplayCurrency}
        rates={calc.rates}
        onRateChange={calc.handleRateChange}
        onRatesLoaded={calc.handleRatesLoaded}
        onClearAll={calc.handleClearAll}
        readOnly={isView}
        showClearAll={isCreate}
        onShare={isView ? onShare : undefined}
      />

      <TravelExpenseEditor
        key={`${mode}-${calc.editorResetKey}`}
        expenses={calc.expenses}
        onAddExpense={calc.addExpense}
        onUpdateExpense={calc.updateExpense}
        onDeleteExpense={calc.deleteExpense}
        mode={mode === "edit" ? "edit" : "create"}
        travelId={mode === "edit" ? tripId : undefined}
        readOnly={isView}
        days={calc.days}
        displayCurrency={calc.displayCurrency}
        rates={calc.rates}
      />

      <SummaryPanel
        tripTitle={calc.tripTitle}
        travelers={calc.travelers}
        days={calc.days}
        total={calc.total}
        sharedTotal={calc.sharedTotal}
        individualTotal={calc.individualTotal}
        perPerson={calc.perPerson}
        perDay={calc.perDay}
        perPersonPerDay={calc.perPersonPerDay}
        displayCurrency={calc.displayCurrency}
        activeCategories={calc.activeCategories}
        activeCount={calc.activeCount}
      />

      <ActionsPanel
        mode={mode}
        isSaving={calc.isSaving}
        onSave={calc.handleSave}
        onCopy={calc.handleCopy}
        onStartEdit={onStartEdit}
        onCancel={onCancel}
        onSaveToGoal={
          mode === "edit" && initialData?.status !== "planned"
            ? handleOpenGoal
            : undefined
        }
        canEdit={initialData?.status !== "completed"}
        onMarkCompleted={
          initialData?.status !== "completed" ? onMarkCompleted : undefined
        }
        isMarkingCompleted={isMarkingCompleted}
      />

      {mode === "edit" && (
        <TravelGoalDialog
          trip={goalTrip}
          open={goalOpen}
          onOpenChange={setGoalOpen}
          userId={userId ?? ""}
          onCompleted={handleGoalCompleted}
          draftPayload={calc.buildPayload()}
          wholeAmount={Math.round(calc.totalUAH)}
        />
      )}

      {isCreate && (
        <Dialog open={calc.pendingDraft !== null} onOpenChange={() => {}}>
          <DialogContent className="sm:max-w-[440px]">
            <DialogHeader>
              <DialogTitle>{t("draftPromptTitle")}</DialogTitle>
              <DialogDescription>
                {t("draftPromptDescription")}
              </DialogDescription>
            </DialogHeader>
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              {t("draftPromptWarning")}
            </p>
            <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={calc.discardDraft}>
                {t("draftPromptDiscard")}
              </Button>
              <Button onClick={calc.resumeDraft}>{t("draftPromptResume")}</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {isCreate && (
        <AuthModal
          open={calc.authOpen}
          onOpenChange={calc.setAuthOpen}
          contextMessage={ta("saveTripAuthMessage")}
        />
      )}
    </div>
  );
}
