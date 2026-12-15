import { AlertCircle, CheckCircle2 } from "lucide-react";
import { CONFIDENCE_THRESHOLD } from "@/lib/sorting";

interface ConfidenceChipProps {
  confidence: number;
  needsReview?: boolean;
  threshold?: number;
  variant?: "compact" | "detailed";
}

export function ConfidenceChip({
  confidence,
  needsReview,
  threshold = CONFIDENCE_THRESHOLD,
  variant = "compact",
}: ConfidenceChipProps) {
  const isLow = needsReview ?? confidence < threshold;
  const formatted = confidence.toFixed(2);

  if (variant === "detailed") {
    return (
      <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Model Confidence
          </span>
          <div className="flex items-center gap-gutter-sm">
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {formatted}
            </span>
            {isLow ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container border border-light-warning font-label text-label-sm uppercase">
                <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>Needs review</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-light-success-container text-light-on-success-container border border-light-success font-label text-label-sm uppercase">
                <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>High confidence</span>
              </span>
            )}
          </div>
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          High confidence is not a guarantee. Safety rules override score.
        </p>
      </div>
    );
  }

  if (isLow) {
    return (
      <span
        className="inline-flex items-center gap-1 font-mono text-mono-md text-light-on-warning-container bg-light-warning-container border border-light-warning px-2 py-0.5 rounded-full tabular-nums whitespace-nowrap"
        title={`Confidence ${formatted} is below ${threshold.toFixed(2)} — Needs review`}
      >
        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>{formatted}</span>
        <span className="font-label text-label-sm uppercase">Needs review</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
      <span>{formatted}</span>
    </span>
  );
}
