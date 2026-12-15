import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import type { SlaRisk } from "@/lib/types";

interface SlaRiskIndicatorProps {
  predictedHours: number;
  slaLimitHours: number;
  slaRisk: SlaRisk;
  variant?: "compact" | "detailed";
  waitingLabel?: string;
  showHoursFooter?: boolean;
}

const RISK_META: Record<
  SlaRisk,
  {
    pillClasses: string;
    barClasses: string;
    textClasses: string;
    badgeLabel: string;
    shortLabel: string;
    Icon: typeof AlertTriangle;
  }
> = {
  HIGH: {
    pillClasses: "bg-light-error text-light-on-error",
    barClasses: "bg-light-error",
    textClasses: "text-light-on-error-container",
    badgeLabel: "HIGH • BREACH RISK",
    shortLabel: "HIGH",
    Icon: AlertTriangle,
  },
  MEDIUM: {
    pillClasses:
      "bg-light-warning-container text-light-on-warning-container border border-light-warning",
    barClasses: "bg-light-primary",
    textClasses: "text-light-on-warning-container",
    badgeLabel: "MEDIUM • WATCH",
    shortLabel: "Med",
    Icon: Clock,
  },
  LOW: {
    pillClasses:
      "bg-light-success-container text-light-on-success-container border border-light-success",
    barClasses: "bg-light-success",
    textClasses: "text-light-on-success-container",
    badgeLabel: "LOW • ON TRACK",
    shortLabel: "Low",
    Icon: CheckCircle2,
  },
};

export function SlaRiskIndicator({
  predictedHours,
  slaLimitHours,
  slaRisk,
  variant = "compact",
  waitingLabel,
  showHoursFooter = true,
}: SlaRiskIndicatorProps) {
  const meta = RISK_META[slaRisk];
  const Icon = meta.Icon;
  const ratio = slaLimitHours > 0 ? Math.min(100, Math.round((predictedHours / slaLimitHours) * 80)) : 80;
  const barWidthPct = slaRisk === "HIGH" ? Math.max(85, ratio) : Math.max(18, ratio);

  if (variant === "detailed") {
    return (
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-md flex-wrap">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            SLA risk (<span className="font-mono tabular-nums">{slaLimitHours}h</span> limit)
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-label text-label-sm uppercase ${meta.pillClasses}`}
          >
            <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>{meta.badgeLabel}</span>
          </span>
        </div>
        <div
          className="w-full h-2 rounded-full bg-light-surface-container-low overflow-hidden"
          role="progressbar"
          aria-valuenow={predictedHours}
          aria-valuemin={0}
          aria-valuemax={Math.max(predictedHours, slaLimitHours)}
          aria-label={`Predicted ${predictedHours} hours versus ${slaLimitHours} hour SLA limit`}
        >
          <div
            className={`h-full rounded-full transition-all duration-surface-enter ${meta.barClasses}`}
            style={{ width: `${Math.min(100, barWidthPct)}%` }}
          />
        </div>
        {showHoursFooter ? (
          <div className="flex items-center justify-between font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            <span>Predicted: {predictedHours.toFixed(1)}h</span>
            <span>Limit: {slaLimitHours.toFixed(1)}h</span>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1 min-w-[92px]">
      <span
        className={`inline-flex items-center gap-1 font-mono text-label-sm tabular-nums whitespace-nowrap ${meta.textClasses}`}
      >
        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>
          {meta.shortLabel} • {waitingLabel ?? `${predictedHours.toFixed(0)}h / ${slaLimitHours}h`}
        </span>
      </span>
      <div className="w-full h-1.5 rounded-full bg-light-surface-container-low overflow-hidden">
        <div
          className={`h-full rounded-full ${meta.barClasses}`}
          style={{ width: `${Math.min(100, barWidthPct)}%` }}
        />
      </div>
    </div>
  );
}
