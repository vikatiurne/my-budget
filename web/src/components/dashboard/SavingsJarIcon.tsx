"use client";

import { useId } from "react";

interface SavingsJarIconProps {
  balance: number;
  maxBalance?: number;
  fillPercent?: number;
  className?: string;
}

const JAR_TOP = 13;
const JAR_HEIGHT = 29;

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

export function SavingsJarIcon({
  balance,
  maxBalance = 50000,
  fillPercent,
  className,
}: SavingsJarIconProps) {
  const rawFill =
    fillPercent ?? (maxBalance > 0 ? (balance / maxBalance) * 100 : 0);
  const percent = clampPercent(rawFill);
  const fillHeight = (JAR_HEIGHT * percent) / 100;
  const fillY = JAR_TOP + JAR_HEIGHT - fillHeight;
  const clipId = `savings-jar-${useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M12 16c0-2.2 1.8-4 4-4h16c2.2 0 4 1.8 4 4v19c0 5.5-4.5 9-12 9s-12-3.5-12-9V16Z" />
        </clipPath>
      </defs>

      <rect
        x="16"
        y="5"
        width="16"
        height="5"
        rx="2.5"
        fill="rgba(255,255,255,0.16)"
        stroke="rgba(255,255,255,0.72)"
        strokeWidth="1.6"
      />
      <path
        d="M14.5 13h19"
        stroke="rgba(255,255,255,0.72)"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12 16c0-2.2 1.8-4 4-4h16c2.2 0 4 1.8 4 4v19c0 5.5-4.5 9-12 9s-12-3.5-12-9V16Z"
        fill="rgba(255,255,255,0.06)"
        stroke="rgba(255,255,255,0.72)"
        strokeWidth="1.8"
      />

      <g clipPath={`url(#${clipId})`}>
        <rect
          x="11"
          y={fillY}
          width="26"
          height={fillHeight}
          fill="#F5C542"
          className="transition-all duration-300 ease-out"
        />
      </g>

      <path
        d="M17 14.5c1.5 1.1 4.5 1.7 7 1.7s5.5-.6 7-1.7"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="1.2"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
