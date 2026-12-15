"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Search } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfidenceChip } from "@/components/ConfidenceChip";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { KpiTile } from "@/components/KpiTile";
import { PriorityBadge } from "@/components/PriorityBadge";
import { SafetyBanner } from "@/components/SafetyBanner";
import { SlaRiskIndicator } from "@/components/SlaRiskIndicator";
import { CardSkeleton, ErrorState, KpiSkeleton } from "@/components/StateViews";
import { getDashboardStats, listComplaints } from "@/lib/api";
import {
  CATEGORY_LABELS,
  formatWaitingDuration,
  sortComplaints,
} from "@/lib/sorting";
import { useGrievanceStore } from "@/lib/store";
import { useSession } from "@/lib/session-store";
import type { Complaint, DashboardStats } from "@/lib/types";

export default function DashboardPage() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const storeComplaints = useGrievanceStore((s) => s.complaints);
  const confidenceThreshold = useGrievanceStore((s) => s.confidenceThreshold);
  const lastSafetyPulseAt = useGrievanceStore((s) => s.lastSafetyPulseAt);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dateWindow, setDateWindow] = useState("today");
  const [pulseSafety, setPulseSafety] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, dashStats] = await Promise.all([
        listComplaints(),
        getDashboardStats(),
      ]);
      setComplaints(rows);
      setStats(dashStats);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load control desk."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Keep derived state synced immediately when store mutates
  useEffect(() => {
    if (loading) return;
    setComplaints(sortComplaints(storeComplaints));
    void getDashboardStats().then(setStats).catch(() => {});
  }, [storeComplaints, loading]);

  useEffect(() => {
    if (!lastSafetyPulseAt) return;
    setPulseSafety(true);
    const t = setTimeout(() => setPulseSafety(false), 3000);
    return () => clearTimeout(t);
  }, [lastSafetyPulseAt]);

  const activeComplaints = useMemo(
    () => complaints.filter((c) => c.status !== "RESOLVED"),
    [complaints]
  );

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeComplaints.filter((c) => {
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.recommended_office.toLowerCase().includes(q) ||
        (c.feeder ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeComplaints, search]);

  const safetyItems = useMemo(
    () => activeComplaints.filter((c) => c.safety_flag),
    [activeComplaints]
  );

  const reviewItems = useMemo(
    () => activeComplaints.filter((c) => c.needs_review).slice(0, 4),
    [activeComplaints]
  );

  const columns: DataTableColumn<Complaint>[] = [
    {
      key: "id",
      header: "ID",
      className: "whitespace-nowrap",
      render: (c) => (
        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
          {c.id}
        </span>
      ),
    },
    {
      key: "complaint",
      header: "Complaint & Feeder",
      render: (c) => (
        <div>
          <p
            className={`font-body text-body-md text-light-on-surface ${
              c.safety_flag ? "font-medium" : ""
            }`}
          >
            {c.text}
          </p>
          <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
            {c.feeder ?? c.recommended_office} • {c.consumer_account}
          </span>
        </div>
      ),
    },
    {
      key: "priority",
      header: "Priority",
      className: "whitespace-nowrap",
      render: (c) => <PriorityBadge priority={c.priority} />,
    },
    {
      key: "sla",
      header: "SLA Window",
      className: "whitespace-nowrap",
      render: (c) => (
        <SlaRiskIndicator
          predictedHours={c.predicted_hours}
          slaLimitHours={c.sla_limit_hours}
          slaRisk={c.sla_risk}
          waitingLabel={formatWaitingDuration(c.submitted_at)}
        />
      ),
    },
    {
      key: "confidence",
      header: "Conf.",
      className: "whitespace-nowrap",
      render: (c) => (
        <ConfidenceChip
          confidence={c.confidence}
          needsReview={c.needs_review}
          threshold={confidenceThreshold}
        />
      ),
    },
    {
      key: "office",
      header: "Office",
      render: (c) => (
        <span className="font-body text-body-sm text-light-on-surface-variant">
          {c.recommended_office}
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      className: "whitespace-nowrap",
      render: (c) => (
        <Link
          href={`/complaints/${encodeURIComponent(c.id)}`}
          onClick={(e) => e.stopPropagation()}
          className={`inline-flex items-center justify-center min-h-8 px-3 py-1 rounded font-label text-label-sm ${
            c.safety_flag
              ? "bg-light-primary text-light-on-primary hover:opacity-90"
              : "border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
          }`}
        >
          Review
        </Link>
      ),
    },
  ];

  const categoryMax = stats
    ? Math.max(
        1,
        stats.by_category.SUPPLY,
        stats.by_category.BILLING,
        stats.by_category.METER,
        stats.by_category.SAFETY
      )
    : 1;

  const topStrip =
    safetyItems.length > 0 ? (
      <SafetyBanner
        variant="strip"
        pulse={pulseSafety}
        title="SAFETY RULE TRIGGERED:"
        message={`${safetyItems.length} active electrical ${
          safetyItems.length === 1 ? "hazard" : "hazards"
        } (${safetyItems
          .map((s) => `${s.id} ${s.feeder ?? s.recommended_office}`)
          .join(", ")}) require immediate dispatch.`}
        actionLabel="Inspect Alerts"
        actionHref="/safety"
      />
    ) : null;

  return (
    <AppShell
      title="OPERATOR CONTROL DESK"
      topStrip={topStrip}
      headerRight={
        <>
          <div className="relative min-w-[210px]">
            <Search
              className="w-[15px] h-[15px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search DEMO ID..."
              aria-label="Search by complaint ID"
              className="w-full min-h-9 pl-9 pr-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md focus:border-light-secondary focus:ring-light-secondary"
            />
          </div>

          <select
            aria-label="Date filter"
            value={dateWindow}
            onChange={(e) => setDateWindow(e.target.value)}
            className="min-h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-label-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            <option value="today">16 Dec 2026 (IST)</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
          </select>

          <Link
            href="/safety"
            aria-label={`Notifications (${safetyItems.length} safety alerts)`}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
          >
            <Bell className="w-[17px] h-[17px]" aria-hidden="true" />
            {safetyItems.length > 0 ? (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-light-error" />
            ) : null}
          </Link>
        </>
      }
    >
      {error ? <ErrorState message={error} onRetry={() => void loadData()} /> : null}

      {/* Asymmetric KPI Row (5 / 3 / 2 / 2 cols) */}
      {loading || !stats ? (
        <KpiSkeleton count={4} />
      ) : (
        <section
          aria-label="Key operational metrics"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-gutter-lg items-stretch"
        >
          <KpiTile
            className="lg:col-span-5"
            label="OPEN GRIEVANCE QUEUE"
            value={stats.open_count}
            rightMeta="16 Dec, 00:42 IST"
            subtext={`Across ${stats.office_metrics.length} feeders • ${user?.office ?? "Sector 14 Sub-Division"}`}
          />
          <KpiTile
            className="lg:col-span-3"
            variant="amber-top"
            label="NEEDS REVIEW"
            value={stats.needs_review_count}
            subtext={`Conf < ${confidenceThreshold.toFixed(2)}`}
          />
          <KpiTile
            className="lg:col-span-2"
            label="SLA AT RISK"
            value={stats.sla_at_risk_count}
            valueTone="error"
            subtext="< 2h"
          />
          <KpiTile
            className="lg:col-span-2"
            variant="red-solid"
            label="SAFETY ALERTS"
            value={stats.safety_alerts_count}
            subtext="Immediate"
            pulse={pulseSafety}
          />
        </section>
      )}

      {/* Main Asymmetric Split: Priority Queue Table (8 cols) + Right Rail (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        <section id="priority-queue" className="lg:col-span-8 flex flex-col gap-gutter-md">
          <DataTable
            columns={columns}
            rows={filteredQueue}
            getRowKey={(c) => c.id}
            loading={loading}
            error={error}
            onRetry={() => void loadData()}
            onRowClick={(c) =>
              router.push(`/complaints/${encodeURIComponent(c.id)}`)
            }
            getRowClassName={(c) =>
              c.safety_flag
                ? "border-l-[3px] border-l-light-error bg-light-surface-container-lowest hover:bg-light-surface-container-low"
                : "bg-light-surface-container-lowest hover:bg-light-surface-container-low"
            }
            emptyTitle="No matching active complaints"
            emptyDescription="Clear the search filter or inspect resolved items in Analytics."
            emptyActionLabel="Reset search"
            onEmptyAction={() => setSearch("")}
            headerSlot={
              <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                    PRIORITY TRIAGE QUEUE
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Sorted safety-first, then SLA risk, then time waiting
                  </p>
                </div>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {filteredQueue.length} active records
                </span>
              </div>
            }
          />
        </section>

        {/* Right Detail Rail (4 cols) */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
          {loading || !stats ? (
            <>
              <CardSkeleton lines={4} />
              <CardSkeleton lines={4} />
            </>
          ) : (
            <>
              {/* Complaints by Category */}
              <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    COMPLAINTS BY CATEGORY
                  </h2>
                  <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                    n = {stats.total_count}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  {(
                    [
                      { key: "SUPPLY", isSafety: false },
                      { key: "BILLING", isSafety: false },
                      { key: "METER", isSafety: false },
                      { key: "SAFETY", isSafety: true },
                    ] as const
                  ).map(({ key, isSafety }) => {
                    const count = stats.by_category[key];
                    const widthPct = Math.max(
                      8,
                      Math.round((count / categoryMax) * 100)
                    );
                    return (
                      <div key={key} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <span
                            className={`font-body text-body-sm ${
                              isSafety
                                ? "text-light-on-error-container"
                                : "text-light-on-surface"
                            }`}
                          >
                            {CATEGORY_LABELS[key]}
                          </span>
                          <span
                            className={`font-mono text-mono-md tabular-nums ${
                              isSafety
                                ? "text-light-on-error-container"
                                : "text-light-on-surface"
                            }`}
                          >
                            {count}
                          </span>
                        </div>
                        <div
                          className={`w-full h-2 rounded-full overflow-hidden ${
                            isSafety
                              ? "bg-light-error-container"
                              : "bg-light-surface-container-low"
                          }`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-surface-enter ${
                              isSafety ? "bg-light-error" : "bg-light-secondary"
                            }`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Needs Human Review List */}
              <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    NEEDS HUMAN REVIEW
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container font-mono text-label-sm tabular-nums">
                    {stats.needs_review_count}
                  </span>
                </div>

                {reviewItems.length === 0 ? (
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    All low-confidence complaints have been reviewed.
                  </p>
                ) : (
                  <ul className="flex flex-col divide-y divide-light-outline-variant">
                    {reviewItems.map((item) => (
                      <li
                        key={item.id}
                        className="py-gutter-sm flex items-center justify-between gap-gutter-sm"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-gutter-xs">
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              {item.id}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-light-warning-container text-light-on-warning-container font-mono text-label-sm tabular-nums">
                              {item.confidence.toFixed(2)}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                            {item.text}
                          </p>
                        </div>
                        <Link
                          href={`/complaints/${encodeURIComponent(item.id)}`}
                          className="inline-flex items-center justify-center min-h-8 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm shrink-0"
                        >
                          Review
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </aside>
      </div>
    </AppShell>
  );
}
