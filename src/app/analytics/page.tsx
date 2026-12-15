"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock, Download, FileText, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { PlotlyChart, useResolvedChartTokens } from "@/components/PlotlyChart";
import { CardSkeleton, ErrorState } from "@/components/StateViews";
import { listComplaints } from "@/lib/api";
import { deriveDashboardStats } from "@/lib/mocks";
import { OFFICES } from "@/lib/sorting";
import { useGrievanceStore } from "@/lib/store";
import type { Category, Complaint } from "@/lib/types";

export default function AnalyticsPage() {
  const tokens = useResolvedChartTokens();
  const storeComplaints = useGrievanceStore((s) => s.complaints);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dateRange, setDateRange] = useState("16d");
  const [subDivision, setSubDivision] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState<Category | "ALL">("ALL");
  const [officeFilter, setOfficeFilter] = useState("ALL");
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listComplaints();
      setComplaints(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    if (!loading) setComplaints(storeComplaints);
  }, [storeComplaints, loading]);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (categoryFilter !== "ALL" && c.category !== categoryFilter)
        return false;
      if (officeFilter !== "ALL" && c.recommended_office !== officeFilter)
        return false;
      if (
        subDivision !== "ALL" &&
        !c.recommended_office.toLowerCase().includes(subDivision.toLowerCase()) &&
        !(c.feeder ?? "").toLowerCase().includes(subDivision.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, categoryFilter, officeFilter, subDivision]);

  const stats = useMemo(() => deriveDashboardStats(filtered), [filtered]);
  const totalSafe = Math.max(1, stats.total_count);

  const handleExportCsv = () => {
    const header = [
      "id",
      "category",
      "priority",
      "status",
      "office",
      "predicted_hours",
      "sla_limit_hours",
      "confidence",
    ].join(",");
    const lines = filtered.map((c) =>
      [
        c.id,
        c.category,
        c.priority,
        c.status,
        `"${c.recommended_office}"`,
        c.predicted_hours,
        c.sla_limit_hours,
        c.confidence,
      ].join(",")
    );
    const csv = [header, ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "urjasathi-analytics-illustrative.csv";
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice(
      `Exported ${filtered.length} illustrative records to urjasathi-analytics-illustrative.csv.`
    );
  };

  const handleExportPdf = () => {
    setExportNotice(
      "Prepared print/PDF summary view (illustrative data)."
    );
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const peakCount = Math.max(...stats.daily_volume.map((d) => d.count));

  return (
    <AppShell
      title="ANALYTICS"
      headerRight={
        <div className="flex items-center gap-gutter-sm">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <FileText className="w-[15px] h-[15px]" aria-hidden="true" />
            <span className="font-label text-label-sm">Export CSV</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-1 rounded bg-light-primary text-light-on-primary hover:opacity-90 transition-opacity duration-state-change"
          >
            <Download className="w-[15px] h-[15px]" aria-hidden="true" />
            <span className="font-label text-label-sm">Export PDF</span>
          </button>
        </div>
      }
    >
      {exportNotice ? (
        <div
          role="status"
          className="rounded p-gutter-md bg-light-surface-container-lowest border border-light-secondary text-light-on-surface flex items-center justify-between gap-gutter-sm"
        >
          <span className="font-label text-label-sm">{exportNotice}</span>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => setExportNotice(null)}
            className="text-light-on-surface-variant hover:text-light-on-surface"
          >
            <X className="w-[15px] h-[15px]" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {/* Filter Bar */}
      <section
        aria-label="Analytics filters"
        className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md"
      >
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Date Range
          </span>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-label-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            <option value="16d">01 Dec – 16 Dec 2026 (IST)</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Sub-Division
          </span>
          <select
            value={subDivision}
            onChange={(e) => setSubDivision(e.target.value)}
            className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            <option value="ALL">All Sub-Divisions</option>
            <option value="Sector 14">Sector 14 Sub-Division</option>
            <option value="Koramangala">33/11 kV Koramangala</option>
            <option value="Whitefield">Whitefield Feeder-4</option>
            <option value="Jayanagar">Jayanagar Central</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Category
          </span>
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as Category | "ALL")
            }
            className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            <option value="ALL">All Categories</option>
            <option value="SUPPLY">Supply</option>
            <option value="BILLING">Billing</option>
            <option value="METER">Meter</option>
            <option value="SAFETY">Safety</option>
          </select>
        </label>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Resolving Office
          </span>
          <select
            value={officeFilter}
            onChange={(e) => setOfficeFilter(e.target.value)}
            className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            <option value="ALL">All Offices</option>
            {OFFICES.map((off) => (
              <option key={off} value={off}>
                {off}
              </option>
            ))}
          </select>
        </label>
      </section>

      {error ? (
        <ErrorState message={error} onRetry={() => void loadAnalytics()} />
      ) : loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-5">
            <CardSkeleton lines={5} />
          </div>
          <div className="lg:col-span-4">
            <CardSkeleton lines={5} />
          </div>
          <div className="lg:col-span-3">
            <CardSkeleton lines={5} />
          </div>
        </div>
      ) : (
        <>
          {/* ROW 1: Asymmetric 5 / 4 / 3 Distribution Charts */}
          <section
            aria-label="Distribution charts"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
          >
            {/* 1. Donut Chart: Category Share (Plotly) */}
            <article className="lg:col-span-5 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  CATEGORY SHARE
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  n = {stats.total_count}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-gutter-md">
                <div className="sm:col-span-7">
                  <PlotlyChart
                    className="w-full h-44"
                    ariaLabel="Donut chart of complaints by category"
                    data={[
                      {
                        type: "pie",
                        hole: 0.62,
                        values: [
                          stats.by_category.SUPPLY,
                          stats.by_category.BILLING,
                          stats.by_category.METER,
                          stats.by_category.SAFETY,
                        ],
                        labels: ["Supply", "Billing", "Meter", "Safety"],
                        marker: {
                          colors: [
                            tokens.inkNavy,
                            tokens.electricAmber,
                            tokens.outline,
                            tokens.safetyRed,
                          ],
                          line: { color: tokens.surface, width: 2 },
                        },
                        textinfo: "none",
                        hovertemplate:
                          "%{label}: %{value} (%{percent})<extra></extra>",
                      },
                    ]}
                    layout={{
                      showlegend: false,
                      margin: { l: 8, r: 8, t: 8, b: 8 },
                      annotations: [
                        {
                          text: `<b>${stats.total_count}</b><br><span style="font-size:10px">Total</span>`,
                          showarrow: false,
                          font: {
                            family: "IBM Plex Mono, monospace",
                            size: 16,
                            color: tokens.inkNavy,
                          },
                        },
                      ],
                    }}
                  />
                </div>

                <ul className="sm:col-span-5 flex flex-col gap-gutter-xs">
                  {[
                    {
                      label: "Supply",
                      val: stats.by_category.SUPPLY,
                      swatch: "bg-light-secondary",
                    },
                    {
                      label: "Billing",
                      val: stats.by_category.BILLING,
                      swatch: "bg-light-primary",
                    },
                    {
                      label: "Meter",
                      val: stats.by_category.METER,
                      swatch: "bg-light-outline",
                    },
                    {
                      label: "Safety",
                      val: stats.by_category.SAFETY,
                      swatch: "bg-light-error",
                    },
                  ].map((item) => (
                    <li
                      key={item.label}
                      className="flex items-center justify-between gap-gutter-xs"
                    >
                      <span className="flex items-center gap-gutter-xs">
                        <span
                          className={`w-3 h-3 rounded-sm shrink-0 ${item.swatch}`}
                        />
                        <span className="font-body text-body-sm text-light-on-surface">
                          {item.label}
                        </span>
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {Math.round((item.val / totalSafe) * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            {/* 2. Bar Chart: By Status */}
            <article className="lg:col-span-4 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  BY STATUS
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  n = {stats.total_count}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {[
                  {
                    label: "Open",
                    val: stats.by_status.OPEN,
                    bar: "bg-light-primary",
                    valTone: "text-light-on-surface",
                  },
                  {
                    label: "In progress",
                    val: stats.by_status.IN_PROGRESS,
                    bar: "bg-light-secondary",
                    valTone: "text-light-on-surface",
                  },
                  {
                    label: "Resolved",
                    val: stats.by_status.RESOLVED,
                    bar: "bg-light-success",
                    valTone: "text-light-success",
                  },
                ].map((row) => (
                  <div key={row.label} className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-light-on-surface">
                        {row.label}
                      </span>
                      <span
                        className={`font-mono text-mono-md tabular-nums ${row.valTone}`}
                      >
                        {row.val}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.bar}`}
                        style={{
                          width: `${Math.max(
                            6,
                            Math.round((row.val / totalSafe) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* 3. Bar Chart: By Priority */}
            <article className="lg:col-span-3 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  BY PRIORITY
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  n = {stats.total_count}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {[
                  {
                    label: "Urgent",
                    val: stats.by_priority.URGENT,
                    bar: "bg-light-error",
                    text: "text-light-error",
                  },
                  {
                    label: "High",
                    val: stats.by_priority.HIGH,
                    bar: "bg-light-primary",
                    text: "text-light-on-surface",
                  },
                  {
                    label: "Normal",
                    val: stats.by_priority.NORMAL,
                    bar: "bg-light-secondary",
                    text: "text-light-on-surface",
                  },
                ].map((row) => (
                  <div key={row.label} className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between">
                      <span className={`font-label text-label-sm ${row.text}`}>
                        {row.label}
                      </span>
                      <span
                        className={`font-mono text-mono-md tabular-nums ${row.text}`}
                      >
                        {row.val}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                      <div
                        className={`h-full rounded-full ${row.bar}`}
                        style={{
                          width: `${Math.max(
                            6,
                            Math.round((row.val / totalSafe) * 100)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>

          {/* ROW 2: Asymmetric 7 / 5 Line Chart + Average Resolution Hours by Office */}
          <section
            aria-label="Trend and office performance charts"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
          >
            {/* Line Chart: Complaints per Day (Plotly) */}
            <article className="lg:col-span-7 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  COMPLAINTS PER DAY
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  Avg{" "}
                  {(
                    stats.daily_volume.reduce((s, d) => s + d.count, 0) / 7
                  ).toFixed(1)}{" "}
                  / day
                </span>
              </div>

              <PlotlyChart
                className="w-full h-48"
                ariaLabel="Line chart of daily complaints over 7 days"
                data={[
                  {
                    type: "scatter",
                    mode: "lines+markers",
                    x: stats.daily_volume.map((d) => d.day),
                    y: stats.daily_volume.map((d) => d.count),
                    fill: "tozeroy",
                    fillcolor: tokens.track,
                    line: { color: tokens.inkNavy, width: 2.5 },
                    marker: {
                      size: stats.daily_volume.map((d) =>
                        d.count === peakCount ? 9 : 7
                      ),
                      color: stats.daily_volume.map((d) =>
                        d.count === peakCount
                          ? tokens.electricAmber
                          : tokens.inkNavy
                      ),
                      line: { color: tokens.inkNavy, width: 1.5 },
                    },
                  },
                ]}
                layout={{
                  margin: { l: 32, r: 12, t: 10, b: 28 },
                  xaxis: {
                    showgrid: false,
                    zeroline: false,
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

            {/* Average Resolution Hours by Office */}
            <article className="lg:col-span-5 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  AVG RESOLUTION BY OFFICE
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  Target: 4.5h
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {stats.office_metrics.slice(0, 5).map((m) => {
                  const maxH = Math.max(
                    1,
                    ...stats.office_metrics.map((o) => o.avg_hours)
                  );
                  const widthPct = Math.max(
                    12,
                    Math.round((m.avg_hours / maxH) * 95)
                  );
                  return (
                    <div key={m.office} className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span
                          className={`font-label text-label-sm ${
                            m.breach
                              ? "text-light-error"
                              : "text-light-on-surface"
                          }`}
                        >
                          {m.office}
                          {m.breach ? " (SLA Breach)" : ""}
                        </span>
                        <span
                          className={`font-mono text-mono-md tabular-nums ${
                            m.breach
                              ? "text-light-error"
                              : "text-light-on-surface"
                          }`}
                        >
                          {m.avg_hours.toFixed(1)}h
                        </span>
                      </div>
                      <div
                        className={`w-full h-2.5 rounded-full overflow-hidden ${
                          m.breach
                            ? "bg-light-error-container"
                            : "bg-light-surface-container-low"
                        }`}
                      >
                        <div
                          className={`h-full rounded-full ${
                            m.breach
                              ? "bg-light-error"
                              : m.avg_hours > 3.5
                                ? "bg-light-primary"
                                : "bg-light-secondary"
                          }`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          </section>

          {/* ROW 3: SLA Performance Tile + Top 5 Slow Categories List */}
          <section
            aria-label="SLA performance and slow categories"
            className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch"
          >
            <article className="lg:col-span-4 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  SLA PERFORMANCE
                </h2>
                <Clock
                  className="w-5 h-5 text-light-on-surface-variant"
                  aria-hidden="true"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <p className="font-mono text-display-lg text-light-on-surface tabular-nums">
                  {stats.sla_compliance_pct.toFixed(1)}%
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Within SLA deadline target
                </p>
              </div>

              <div className="w-full h-2.5 rounded-full bg-light-error-container overflow-hidden flex">
                <div
                  className="h-full bg-light-success"
                  style={{ width: `${stats.sla_compliance_pct}%` }}
                />
              </div>

              <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  Breached / high risk
                </span>
                <span className="font-mono text-mono-md text-light-error tabular-nums">
                  {stats.sla_breach_pct.toFixed(1)}% ({stats.sla_at_risk_count})
                </span>
              </div>
            </article>

            <article className="lg:col-span-8 h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  TOP 5 SLOW CATEGORIES
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant">
                  Derived from active + resolved records
                </span>
              </div>

              <ol className="divide-y divide-light-outline-variant">
                {stats.slow_categories.map((item, idx) => (
                  <li
                    key={item.label + idx}
                    className="py-3 flex items-center justify-between gap-gutter-md"
                  >
                    <div className="flex items-center gap-gutter-sm">
                      <span
                        className={`font-mono text-mono-md tabular-nums ${
                          item.breach
                            ? "text-light-error"
                            : "text-light-on-surface-variant"
                        }`}
                      >
                        {idx + 1}.
                      </span>
                      <span className="font-body text-body-md text-light-on-surface">
                        {item.label}
                      </span>
                    </div>
                    {item.breach ? (
                      <span className="px-gutter-sm py-0.5 rounded bg-light-error-container text-light-on-error-container font-mono text-label-sm tabular-nums whitespace-nowrap">
                        {item.avg_hours.toFixed(1)}h avg (SLA Breach)
                      </span>
                    ) : (
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                        {item.avg_hours.toFixed(1)}h avg
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </article>
          </section>
        </>
      )}
    </AppShell>
  );
}
