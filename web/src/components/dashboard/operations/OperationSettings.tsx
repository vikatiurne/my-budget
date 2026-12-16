'use client';

import { useTranslations } from "next-intl";
import type { Transaction } from "@/lib/types";
import type { ICalculationInfo } from "@/types/types";
import { formatCurrency } from "@/lib/format";
import { Button } from "@/components/UI/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/UI/dialog";
import { Select } from "@/components/UI/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/UI/sheet";

interface OperationSettingsProps {
  operation: Transaction | null;
  trips: ICalculationInfo[];
  tripId: string;
  onTripIdChange: (tripId: string) => void;
  isMobile: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: () => void;
}

export function OperationSettings({
  operation,
  trips,
  tripId,
  onTripIdChange,
  isMobile,
  isSaving,
  onClose,
  onSave,
}: OperationSettingsProps) {
  const t = useTranslations("Dashboard.operations");

  const body = operation ? (
    <div className="space-y-4">
      <div>
        <p className="mb-1 truncate text-sm font-semibold text-foreground">
          {operation.title}
        </p>
        <p className="mb-2 text-xs text-muted-foreground">
          {formatCurrency(operation.amount)}
        </p>
        <Select
          value={tripId}
          onChange={(event) => onTripIdChange(event.target.value)}
          className="h-10 py-2"
        >
          <option value="">{t("noTrip")}</option>
          {trips.map((trip) => (
            <option key={trip._id} value={trip._id}>
              {trip.title}
            </option>
          ))}
        </Select>
      </div>
      <div className="flex flex-col-reverse gap-2 sm:flex-row">
        <Button
          type="button"
          variant="outline"
          className="h-10 w-full sm:w-auto"
          onClick={onClose}
        >
          {t("cancel")}
        </Button>
        <Button
          type="button"
          className="h-10 w-full sm:flex-1"
          disabled={isSaving}
          onClick={onSave}
        >
          {isSaving ? t("saving") : t("save")}
        </Button>
      </div>
    </div>
  ) : null;

  if (isMobile) {
    return (
      <Sheet
        open={Boolean(operation)}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent
          side="bottom"
          closeLabel={t("cancel")}
          overlayLabel={t("cancel")}
          className="h-[55vh] max-h-[60vh] overflow-y-auto rounded-t-3xl pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
        >
          <SheetHeader>
            <SheetTitle>{t("tripSettingsTitle")}</SheetTitle>
            <SheetDescription>{t("tripSettingsDescription")}</SheetDescription>
          </SheetHeader>
          {body}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog
      open={Boolean(operation)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{t("tripSettingsTitle")}</DialogTitle>
          <DialogDescription>{t("tripSettingsDescription")}</DialogDescription>
        </DialogHeader>
        {body}
      </DialogContent>
    </Dialog>
  );
}
