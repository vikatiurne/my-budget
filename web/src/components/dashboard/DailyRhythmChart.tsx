"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTranslations } from "next-intl";
import type { DailyChartPoint } from "@/lib/types";
import { formatCurrency } from "@/lib/format";
import { Badge } from "@/components/UI/badge";

interface DailyRhythmChartProps {
  data: DailyChartPoint[];
  dailyLimit: number;
}

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}) {
  const t = useTranslations("Dashboard.rhythm");

  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-white px-3 py-2 text-sm shadow-md">
      <p className="font-medium text-foreground">
        {label === "today" || label === "Сьог."
          ? t("today")
          : t("day", { day: label ?? "" })}
      </p>
      <p className="text-muted-foreground">{formatCurrency(payload[0].value)}</p>
    </div>
  );
}

export function DailyRhythmChart({ data, dailyLimit }: DailyRhythmChartProps) {
  const t = useTranslations("Dashboard.rhythm");
  const average = Math.round(data.reduce((sum, d) => sum + d.amount, 0) / data.length);
  const inLimit = data.filter((d) => !d.isOverLimit).length;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-5 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-primary" />
          <span>{t("inLimit")}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-[3px] bg-accent" />
          <span>{t("overLimit")}</span>
        </div>
      </div>

      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 8, left: 8, bottom: 0 }} barCategoryGap="18%">
            <CartesianGrid vertical={false} stroke="#EFEAE2" />
            <XAxis
              dataKey="day"
              axisLine={false}
              tickLine={false}
              tick={{ fill: "#7A766F", fontSize: 12 }}
              tickFormatter={(value) =>
                value === "today" ? t("todayShort") : value
              }
              dy={8}
            />
            <YAxis hide domain={[0, 2000]} />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(31,77,63,0.04)" }} />
            <ReferenceLine
              y={dailyLimit}
              stroke="#D97A4A"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
            <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={44}>
              {data.map((entry) => (
                <Cell key={entry.day} fill={entry.isOverLimit ? "#D97A4A" : "#1F4D3F"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">
          {t("average")}{" "}
          <span className="font-semibold text-foreground">
            {formatCurrency(average)}
          </span>
        </p>
        <Badge variant="success" className="self-start px-3 py-1.5 text-sm font-medium">
          {t("inNorm", { inLimit, total: data.length })}
        </Badge>
      </div>
    </div>
  );
}
