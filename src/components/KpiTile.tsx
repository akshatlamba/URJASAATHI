"use client";

import { useEffect, useState } from "react";

interface KpiTileProps {
  label: string;
  value: number | string;
  suffix?: string;
  decimals?: number;
  subtext?: string;
  rightMeta?: string;
  variant?: "default" | "amber-top" | "red-solid";
  valueTone?: "default" | "error" | "success" | "warning";
  numberFont?: "display" | "mono";
  className?: string;
  pulse?: boolean;
}

export function KpiTile({
  label,
  value,
  suffix = "",
  decimals = 0,
  subtext,
  rightMeta,
  variant = "default",
  valueTone = "default",
  numberFont = "display",
  className = "",
  pulse = false,
}: KpiTileProps) {
  const numericTarget = typeof value === "number" ? value : null;
  const [displayNum, setDisplayNum] = useState<number>(numericTarget ?? 0);

  useEffect(() => {
    if (numericTarget === null) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setDisplayNum(numericTarget);
      return;
    }

    let rafId = 0;
    const duration = 380;
    const startVal = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayNum(startVal + (numericTarget - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayNum(numericTarget);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [numericTarget]);

  const cardSurface =
    variant === "red-solid"
      ? "bg-light-error text-light-on-error border border-light-error"
      : variant === "amber-top"
        ? "bg-light-surface-container-lowest border border-light-outline-variant border-t-[3px] border-t-light-primary"
        : "bg-light-surface-container-lowest border border-light-outline-variant";

  const labelColor =
    variant === "red-solid"
      ? "text-light-on-error"
      : valueTone === "error"
        ? "text-light-on-error-container"
        : "text-light-on-surface-variant";

  const numberColor =
    variant === "red-solid"
      ? "text-light-on-error"
      : valueTone === "error"
        ? "text-light-error"
        : valueTone === "success"
          ? "text-light-success"
          : valueTone === "warning"
            ? "text-light-on-warning-container"
            : "text-light-on-surface";

  const metaColor =
    variant === "red-solid"
      ? "text-light-on-error"
      : "text-light-on-surface-variant";

  const renderedValue =
    numericTarget !== null
      ? `${decimals > 0 ? displayNum.toFixed(decimals) : Math.round(displayNum)}${suffix}`
      : `${value}${suffix}`;

  return (
    <article
      className={`${cardSurface} rounded p-gutter-lg flex flex-col justify-between gap-gutter-sm ${
        pulse ? "animate-safety-pulse" : ""
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className={`font-label text-label-sm uppercase ${labelColor}`}>
          {label}
        </h2>
        {rightMeta ? (
          <span className={`font-mono text-label-sm tabular-nums ${metaColor}`}>
            {rightMeta}
          </span>
        ) : null}
      </div>
      <div className="flex items-baseline justify-between gap-gutter-sm flex-wrap">
        <p
          className={`${
            numberFont === "mono" ? "font-mono" : "font-display"
          } text-display-lg tabular-nums ${numberColor}`}
        >
          {renderedValue}
        </p>
        {subtext ? (
          <span className={`font-mono text-label-sm tabular-nums ${metaColor}`}>
            {subtext}
          </span>
        ) : null}
      </div>
    </article>
  );
}
