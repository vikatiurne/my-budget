"use client";

import { useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/UI/button";
import { Checkbox } from "@/components/UI/checkbox";
import { Input } from "@/components/UI/input";
import { Label } from "@/components/UI/label";
import { formatMoney } from "./currency";
import type { FuelComputation } from "./types";

interface FuelPanelProps {
  fuelDistance: string;
  onFuelDistanceChange: (value: string) => void;
  fuelMileage: string;
  onFuelMileageChange: (value: string) => void;
  fuelPrice: string;
  onFuelPriceChange: (value: string) => void;
  fuelRoundTrip: boolean;
  onFuelRoundTripChange: (value: boolean) => void;
  fuel: FuelComputation;
  editingId: string | null;
  onAdd: () => void;
  onClose: () => void;
}

export function FuelPanel({
  fuelDistance,
  onFuelDistanceChange,
  fuelMileage,
  onFuelMileageChange,
  fuelPrice,
  onFuelPriceChange,
  fuelRoundTrip,
  onFuelRoundTripChange,
  fuel,
  editingId,
  onAdd,
  onClose,
}: FuelPanelProps) {
  const t = useTranslations("TravelCalculator");

  return (
    <div className="mt-6 rounded-xl border border-border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-foreground">
          {t("fuel.title")}
        </span>
        <div className="w-28">
          <Input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={fuelDistance}
            onChange={(event) => onFuelDistanceChange(event.target.value)}
            placeholder={t("fuel.distancePlaceholder")}
            aria-label={t("fuel.distanceLabel")}
            className="h-9!"
          />
        </div>
        <div className="w-24">
          <Input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={fuelMileage}
            onChange={(event) => onFuelMileageChange(event.target.value)}
            placeholder={t("fuel.mileagePlaceholder")}
            aria-label={t("fuel.mileageLabel")}
            className="h-9!"
          />
        </div>
        <div className="w-20">
          <Input
            type="number"
            min="0"
            step="0.1"
            inputMode="decimal"
            value={fuelPrice}
            onChange={(event) => onFuelPriceChange(event.target.value)}
            placeholder={t("fuel.pricePlaceholder")}
            aria-label={t("fuel.priceLabel")}
            className="h-9!"
          />
        </div>
        <Label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-normal text-muted-foreground">
          <Checkbox
            checked={fuelRoundTrip}
            onChange={(event) => onFuelRoundTripChange(event.target.checked)}
          />
          {t("fuel.roundTrip")}
        </Label>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("fuel.close")}
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-muted"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 flex flex-col gap-2 border-t border-border pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-4 sm:gap-y-2">
        <span className="text-xs text-muted-foreground">
          {t("fuel.litersLabel")}{" "}
          <span className="font-bold text-foreground">
            {fuel.liters.toFixed(2)} {t("fuel.litersUnit")}
          </span>
        </span>
        <span className="text-xs text-muted-foreground">
          {t("fuel.costLabel")}{" "}
          <span className="font-bold text-primary">
            {formatMoney(fuel.cost, "UAH")}
          </span>
        </span>
        <Button
          onClick={onAdd}
          size="sm"
          className="w-full sm:ml-auto sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          {editingId ? t("fuel.save") : t("fuel.add")}
        </Button>
      </div>
    </div>
  );
}
