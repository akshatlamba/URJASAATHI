"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AdminGovernanceShell } from "@/components/AdminGovernanceShell";
import { KpiTile } from "@/components/KpiTile";
import { PlotlyChart, useResolvedChartTokens } from "@/components/PlotlyChart";
import { CardSkeleton, ErrorState, KpiSkeleton } from "@/components/StateViews";
import { OfficerFeedbackPanel } from "@/components/stage2/OfficerFeedbackPanel";
import { getModelMetrics, updateConfidenceThreshold } from "@/lib/api";
import { useGrievanceStore } from "@/lib/store";
import type { ModelMetrics } from "@/lib/types";

const CM_LABELS = ["Supply", "Billing", "Meter", "Safety"] as const;

export default function AdminModelPage() {
  const tokens = useResolvedChartTokens();
  const threshold = useGrievanceStore((s) => s.confidenceThreshold);
  const setThreshold = useGrievanceStore((s) => s.setConfidenceThreshold);

  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [thresholdStatus, setThresholdStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const m = await getModelMetrics();
      setMetrics(m);
      setThreshold(m.confidence_threshold);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load model metrics."
      );
    } finally {
      setLoading(false);
    }
  }, [setThreshold]);

  useEffect(() => {
    void loadMetrics();
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [loadMetrics]);

  const handleThresholdChange = useCallback(
    (nextValue: number) => {
      setThreshold(nextValue);
      setThresholdStatus("saving");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        try {
          await updateConfidenceThreshold(nextValue);
          setThresholdStatus("saved");
        } catch {
          setThresholdStatus("error");
        }
      }, 280);
    },
    [setThreshold]
  );

  return (
    <AdminGovernanceShell>
      {error ? (
        <ErrorState message={error} onRetry={() => void loadMetrics()} />
      ) : loading || !metrics ? (
        <div className="flex flex-col gap-gutter-xl">
          <KpiSkeleton count={5} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-5">
              <CardSkeleton lines={5} />
            </div>
            <div className="lg:col-span-7">
              <CardSkeleton lines={5} />
            </div>
          </div>
        </div>
      ) : (
        <section
          aria-label="Model performance"
          className="flex flex-col gap-gutter-xl"
        >
          {/* Responsive 5 KPI Tiles (equal breathing room at 1280px+) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-gutter-md items-stretch">
            <KpiTile
              className="min-w-0"
              label="Macro F1"
              value={metrics.macro_f1}
              decimals={2}
              numberFont="mono"
              subtext="Across 4 categories"
            />
            <KpiTile
              className="min-w-0"
              label="Safety Recall"
              value={metrics.safety_recall}
              decimals={2}
              numberFont="mono"
              valueTone="success"
              subtext="With SOP-01 guardrails"
            />
            <KpiTile
              className="min-w-0"
              label="Time MAE"
              value={metrics.time_mae_hours}
              decimals={2}
              suffix="h"
              numberFont="mono"
              subtext="ETA error"
            />
            <KpiTile
              className="min-w-0"
              label="Override Rate"
              value={metrics.override_rate_pct}
              decimals={1}
              suffix="%"
              numberFont="mono"
              valueTone="warning"
              subtext="Human edits"
            />
            <KpiTile
              className="min-w-0"
              label="Missed Urgent"
              value={metrics.missed_urgent_count}
              numberFont="mono"
              valueTone="success"
              subtext="SOP-01 active"
            />
          </div>

          {/* Row 2: Macro F1 Comparison (5 cols) + Predicted vs Actual Hours (7 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
            <article className="lg:col-span-5 min-w-0 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg xl:p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  MACRO F1 COMPARISON
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant">
                  Validation Split
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {metrics.model_comparison.map((m, idx) => {
                  const barColor = m.active
                    ? "bg-light-primary"
                    : idx === 0
                      ? "bg-light-outline"
                      : "bg-light-secondary";
                  return (
                    <div key={m.name} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-label text-label-sm text-light-on-surface">
                          {m.name}
                        </span>
                        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          {m.macro_f1.toFixed(2)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                        <div
                          className={`h-full rounded-full ${barColor}`}
                          style={{ width: `${Math.round(m.macro_f1 * 100)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>

            <article className="lg:col-span-7 min-w-0 overflow-hidden h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg xl:p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  PREDICTED VS ACTUAL HOURS
                </h2>
                <div className="flex items-center gap-gutter-md font-mono text-label-sm">
                  <span className="inline-flex items-center gap-1.5 text-light-on-surface">
                    <span className="w-3 h-0.5 bg-light-primary inline-block" />
                    Predicted
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant">
                    <span className="w-3 h-0.5 bg-light-secondary inline-block" />
                    Actual
                  </span>
                </div>
              </div>

              <PlotlyChart
                className="w-full h-44"
                ariaLabel="Line chart comparing predicted versus actual resolution hours"
                data={[
                  {
                    type: "scatter",
                    mode: "lines+markers",
                    name: "Predicted",
                    x: metrics.predicted_vs_actual.map((p) => p.period),
                    y: metrics.predicted_vs_actual.map((p) => p.predicted_hours),
                    line: { color: tokens.electricAmber, width: 2.5 },
                    marker: { color: tokens.electricAmber, size: 6 },
                  },
                  {
                    type: "scatter",
                    mode: "lines+markers",
                    name: "Actual",
                    x: metrics.predicted_vs_actual.map((p) => p.period),
                    y: metrics.predicted_vs_actual.map((p) => p.actual_hours),
                    line: { color: tokens.inkNavy, width: 2, dash: "dash" },
                    marker: { color: tokens.inkNavy, size: 6 },
                  },
                ]}
                layout={{
                  showlegend: false,
                  margin: { l: 34, r: 12, t: 10, b: 28 },
                  xaxis: {
                    showgrid: false,
                    tickfont: { family: "IBM Plex Mono, monospace", size: 11 },
                  },
                  yaxis: {
                    gridcolor: tokens.hairline,
                    zeroline: false,
                    tickfont: { family: "IBM Plex Mono, monospace", size: 11 },
                  },
                }}
              />
            </article>
          </div>

          {/* Row 3: Confusion Matrix Heatmap (6 cols) + Calibration Curve & Threshold Slider (6 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
            <article className="lg:col-span-6 min-w-0 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg xl:p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  CATEGORY CONFUSION MATRIX
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant">
                  Actual (rows) vs Predicted
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-center border-collapse">
                  <thead>
                    <tr>
                      <th className="p-gutter-sm text-left font-label text-label-sm text-light-on-surface-variant">
                        Actual \ Pred
                      </th>
                      {CM_LABELS.map((lbl) => (
                        <th
                          key={lbl}
                          className="p-gutter-sm font-label text-label-sm text-light-on-surface"
                        >
                          {lbl}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="font-mono text-mono-md tabular-nums">
                    {metrics.confusion_matrix.matrix.map((row, rIdx) => (
                      <tr key={CM_LABELS[rIdx]}>
                        <td className="p-gutter-sm text-left font-label text-label-sm text-light-on-surface">
                          {CM_LABELS[rIdx]}
                        </td>
                        {row.map((val, cIdx) => {
                          const isDiag = rIdx === cIdx;
                          const isSafetyDiag = isDiag && rIdx === 3;
                          const cellClass = isSafetyDiag
                            ? "bg-light-primary text-light-on-primary font-semibold border border-light-outline-variant"
                            : isDiag
                              ? "bg-light-primary-container text-light-on-primary-container font-semibold border border-light-primary/40"
                              : val >= 3
                                ? "bg-light-surface-container-low text-light-on-surface border border-light-outline-variant"
                                : "bg-light-surface text-light-on-surface border border-light-outline-variant";
                          return (
                            <td key={cIdx} className={`p-gutter-sm ${cellClass}`}>
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>

            <article className="lg:col-span-6 min-w-0 overflow-hidden h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg xl:p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  CALIBRATION &amp; REVIEW THRESHOLD
                </h2>
                <span className="px-gutter-sm py-0.5 rounded bg-light-warning-container text-light-on-warning-container border border-light-warning font-mono text-label-sm tabular-nums whitespace-nowrap shrink-0">
                  Threshold: {threshold.toFixed(2)}
                </span>
              </div>

              <PlotlyChart
                className="w-full h-40"
                ariaLabel="Calibration curve with confidence threshold marker"
                data={[
                  {
                    type: "scatter",
                    mode: "lines",
                    name: "Ideal",
                    x: [0, 1],
                    y: [0, 1],
                    line: { color: tokens.hairline, width: 1.5, dash: "dot" },
                  },
                  {
                    type: "scatter",
                    mode: "lines+markers",
                    name: metrics?.model_version ?? "Model",
                    x: metrics.calibration_curve.map((c) => c.mean_predicted),
                    y: metrics.calibration_curve.map((c) => c.fraction_positive),
                    line: { color: tokens.inkNavy, width: 2.5 },
                    marker: { color: tokens.inkNavy, size: 6 },
                  },
                  {
                    type: "scatter",
                    mode: "lines",
                    name: "Threshold",
                    x: [threshold, threshold],
                    y: [0, 1],
                    line: { color: tokens.electricAmber, width: 2.5 },
                  },
                ]}
                layout={{
                  showlegend: false,
                  margin: { l: 34, r: 12, t: 8, b: 28 },
                  xaxis: {
                    range: [0, 1],
                    showgrid: false,
                    tickfont: { family: "IBM Plex Mono, monospace", size: 11 },
                  },
                  yaxis: {
                    range: [0, 1],
                    gridcolor: tokens.hairline,
                    tickfont: { family: "IBM Plex Mono, monospace", size: 11 },
                  },
                }}
              />

              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="threshold-slider"
                    className="font-label text-label-sm text-light-on-surface"
                  >
                    &ldquo;Needs review&rdquo; confidence threshold
                  </label>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {threshold.toFixed(2)}
                  </span>
                </div>
                <input
                  id="threshold-slider"
                  type="range"
                  min={0.5}
                  max={0.9}
                  step={0.05}
                  value={threshold}
                  onChange={(e) =>
                    handleThresholdChange(parseFloat(e.target.value))
                  }
                  className="w-full accent-light-primary"
                />
                <div className="flex items-center justify-between gap-gutter-sm">
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Predictions below this score are flagged &ldquo;Needs review&rdquo;
                    across the queue and dashboard.
                  </p>
                  {thresholdStatus !== "idle" ? (
                    <span
                      role="status"
                      className={`font-mono text-label-sm shrink-0 ${
                        thresholdStatus === "error"
                          ? "text-light-error"
                          : thresholdStatus === "saved"
                            ? "text-light-success"
                            : "text-light-on-surface-variant"
                      }`}
                    >
                      {thresholdStatus === "saving"
                        ? "Saving..."
                        : thresholdStatus === "saved"
                          ? "Saved"
                          : "Save failed"}
                    </span>
                  ) : null}
                </div>
              </div>
            </article>
          </div>

          <OfficerFeedbackPanel />
        </section>
      )}
    </AdminGovernanceShell>
  );
}
