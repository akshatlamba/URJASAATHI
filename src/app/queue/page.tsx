"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Shield } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfidenceChip } from "@/components/ConfidenceChip";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { KpiTile } from "@/components/KpiTile";
import { PriorityBadge } from "@/components/PriorityBadge";
import { ReviewActions } from "@/components/ReviewActions";
import { SafetyBanner } from "@/components/SafetyBanner";
import { SlaRiskIndicator } from "@/components/SlaRiskIndicator";
import { CardSkeleton, KpiSkeleton } from "@/components/StateViews";
import { listComplaints, submitReview } from "@/lib/api";
import {
  CATEGORY_LABELS,
  formatIstTimestamp,
  formatWaitingDuration,
  sortComplaints,
} from "@/lib/sorting";
import { useGrievanceStore } from "@/lib/store";
import type { Complaint, ReviewDecision } from "@/lib/types";

type QueueFilterMode = "all" | "hazard" | "review";

function TriageWorkbenchInner() {
  const searchParams = useSearchParams();
  const initialFilterParam = searchParams.get("filter");
  const initialMode: QueueFilterMode =
    initialFilterParam === "hazard"
      ? "hazard"
      : initialFilterParam === "review"
        ? "review"
        : "all";

  const storeComplaints = useGrievanceStore((s) => s.complaints);
  const confidenceThreshold = useGrievanceStore((s) => s.confidenceThreshold);
  const lastSafetyPulseAt = useGrievanceStore((s) => s.lastSafetyPulseAt);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<QueueFilterMode>(initialMode);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>("DEMO-101");
  const [submitting, setSubmitting] = useState(false);
  const [pulseSafety, setPulseSafety] = useState(false);

  useEffect(() => {
    if (initialFilterParam === "hazard") setFilterMode("hazard");
    else if (initialFilterParam === "review") setFilterMode("review");
  }, [initialFilterParam]);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listComplaints();
      setComplaints(items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load triage queue."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    if (loading) return;
    setComplaints(sortComplaints(storeComplaints));
  }, [storeComplaints, loading]);

  useEffect(() => {
    if (!lastSafetyPulseAt) return;
    setPulseSafety(true);
    const t = setTimeout(() => setPulseSafety(false), 3000);
    return () => clearTimeout(t);
  }, [lastSafetyPulseAt]);

  const activeQueue = useMemo(
    () => complaints.filter((c) => c.status !== "RESOLVED"),
    [complaints]
  );

  const hazards = useMemo(
    () => activeQueue.filter((c) => c.safety_flag),
    [activeQueue]
  );

  const reviewItems = useMemo(
    () => activeQueue.filter((c) => c.needs_review),
    [activeQueue]
  );

  const slaRiskCount = useMemo(
    () =>
      activeQueue.filter(
        (c) => c.sla_risk === "HIGH" || c.predicted_hours > c.sla_limit_hours
      ).length,
    [activeQueue]
  );

  const triagedTodayCount = useMemo(
    () => complaints.filter((c) => c.status !== "OPEN").length,
    [complaints]
  );

  const visibleQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeQueue.filter((c) => {
      if (filterMode === "hazard" && !c.safety_flag) return false;
      if (filterMode === "review" && !c.needs_review) return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.text.toLowerCase().includes(q) ||
        c.recommended_office.toLowerCase().includes(q) ||
        (c.feeder ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeQueue, filterMode, search]);

  const selectedComplaint = useMemo(() => {
    return (
      complaints.find((c) => c.id === selectedId) ??
      visibleQueue[0] ??
      activeQueue[0] ??
      null
    );
  }, [complaints, selectedId, visibleQueue, activeQueue]);

  const handleDecision = async (decision: ReviewDecision) => {
    setSubmitting(true);
    try {
      await submitReview(decision);
    } finally {
      setSubmitting(false);
    }
  };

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
      key: "text",
      header: "Complaint",
      render: (c) => (
        <div>
          <p
            className={`font-body text-body-md text-light-on-surface ${
              c.safety_flag ? "font-medium" : ""
            }`}
          >
            {c.text}
          </p>
          <span className="font-mono text-label-sm text-light-on-surface-variant">
            {c.feeder ?? c.recommended_office}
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
      key: "sla",
      header: "SLA",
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
  ];

  return (
    <AppShell
      title="GRIEVANCE TRIAGE WORKBENCH"
      headerRight={
        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-label-sm text-light-on-surface">
          <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Safety Override Active</span>
        </span>
      }
    >
      {/* Opaque Red Safety Banner */}
      {hazards.length > 0 ? (
        <SafetyBanner
          variant="card"
          pulse={pulseSafety}
          title="URGENT SAFETY HAZARD"
          idsLabel={hazards.map((h) => h.id).join(" • ")}
          message={`${hazards.length} active electrical ${
            hazards.length === 1 ? "hazard" : "hazards"
          } detected. Hazards bypass confidence gating and sort to top.`}
          actionLabel={`Inspect ${hazards[0].id}`}
          onAction={() => setSelectedId(hazards[0].id)}
        />
      ) : null}

      {/* Asymmetric Editorial KPI Strip (4 / 3 / 3 / 2 cols) */}
      {loading ? (
        <KpiSkeleton count={4} />
      ) : (
        <section
          aria-label="Operational summary"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-gutter-lg items-stretch"
        >
          <KpiTile
            className="lg:col-span-4"
            label="ACTIVE SAFETY HAZARDS"
            value={hazards.length}
            valueTone="error"
            subtext="Immediate dispatch"
            pulse={pulseSafety}
          />
          <KpiTile
            className="lg:col-span-3"
            variant="amber-top"
            label="NEEDS HUMAN REVIEW"
            value={reviewItems.length}
            subtext={`Conf < ${confidenceThreshold.toFixed(2)}`}
          />
          <KpiTile
            className="lg:col-span-3"
            label="SLA AT RISK (< 2H)"
            value={slaRiskCount}
            valueTone="error"
            subtext="Escalation watch"
          />
          <KpiTile
            className="lg:col-span-2"
            label="TRIAGED TODAY"
            value={triagedTodayCount}
            valueTone="success"
            subtext="94.2%"
          />
        </section>
      )}

      {/* Asymmetric Master-Detail: Wide Queue (7 cols) + Narrow Inspection Rail (5 cols) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left Column: Filter Toolbar + Queue Table */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
            <div
              className="flex flex-wrap items-center gap-gutter-xs"
              role="group"
              aria-label="Queue filters"
            >
              <button
                type="button"
                aria-pressed={filterMode === "all"}
                onClick={() => setFilterMode("all")}
                className={`inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded font-label text-label-sm ${
                  filterMode === "all"
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low"
                }`}
              >
                <span>All</span>
                <span className="font-mono tabular-nums">({activeQueue.length})</span>
              </button>
              <button
                type="button"
                aria-pressed={filterMode === "hazard"}
                onClick={() => setFilterMode("hazard")}
                className={`inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded font-label text-label-sm ${
                  filterMode === "hazard"
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low"
                }`}
              >
                <span>Hazards</span>
                <span className="font-mono tabular-nums">({hazards.length})</span>
              </button>
              <button
                type="button"
                aria-pressed={filterMode === "review"}
                onClick={() => setFilterMode("review")}
                className={`inline-flex items-center gap-1.5 min-h-8 px-3 py-1 rounded font-label text-label-sm ${
                  filterMode === "review"
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low"
                }`}
              >
                <span>Needs Review</span>
                <span className="font-mono tabular-nums">({reviewItems.length})</span>
              </button>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search DEMO ID or feeder..."
              aria-label="Search queue"
              className="min-h-8 px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-label-sm focus:border-light-secondary focus:ring-light-secondary"
            />
          </div>

          <DataTable
            columns={columns}
            rows={visibleQueue}
            getRowKey={(c) => c.id}
            loading={loading}
            error={error}
            onRetry={() => void loadQueue()}
            onRowClick={(c) => setSelectedId(c.id)}
            getRowClassName={(c) => {
              const isSelected = selectedComplaint?.id === c.id;
              const leftBorder = c.safety_flag
                ? "border-l-[3px] border-l-light-error"
                : "";
              const bg = isSelected
                ? "bg-light-primary-container"
                : "bg-light-surface-container-lowest hover:bg-light-surface-container-low";
              return `${leftBorder} ${bg}`;
            }}
            emptyTitle="No queued complaints match this filter"
            emptyDescription="Switch back to All to inspect remaining grievances."
            emptyActionLabel="Show all queued"
            onEmptyAction={() => {
              setFilterMode("all");
              setSearch("");
            }}
          />
        </div>

        {/* Right Column: Solid White Human-in-the-Loop Review Rail */}
        <aside
          aria-label="AI recommendation and human review"
          className="lg:col-span-5 flex flex-col gap-gutter-lg"
        >
          {loading ? (
            <CardSkeleton lines={6} />
          ) : !selectedComplaint ? (
            <CardSkeleton lines={4} />
          ) : (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex items-start justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
                <div>
                  <div className="flex items-center gap-gutter-sm flex-wrap">
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {selectedComplaint.id}
                    </span>
                    <PriorityBadge priority={selectedComplaint.priority} />
                  </div>
                  <h2 className="font-headline text-headline-md text-light-on-surface mt-gutter-xs">
                    {selectedComplaint.text}
                  </h2>
                  <p className="font-mono text-label-sm text-light-on-surface-variant mt-1 tabular-nums">
                    {selectedComplaint.consumer_account} •{" "}
                    {selectedComplaint.feeder ??
                      selectedComplaint.recommended_office}{" "}
                    • {formatIstTimestamp(selectedComplaint.submitted_at)}
                  </p>
                </div>
                <Link
                  href={`/complaints/${encodeURIComponent(selectedComplaint.id)}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low whitespace-nowrap shrink-0"
                >
                  <span>Full View</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {/* AI Suggestion Readouts */}
              <div className="grid grid-cols-2 gap-gutter-md">
                <div className="border border-light-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    AI Category
                  </span>
                  <p className="font-title text-title-md text-light-on-surface mt-1">
                    {CATEGORY_LABELS[selectedComplaint.category]}
                  </p>
                </div>
                <div className="border border-light-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Resolving Office
                  </span>
                  <p className="font-title text-title-md text-light-on-surface mt-1">
                    {selectedComplaint.recommended_office}
                  </p>
                </div>
                <div className="border border-light-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Predicted ETA
                  </span>
                  <p className="font-mono text-mono-md text-light-on-surface mt-1 tabular-nums">
                    {selectedComplaint.predicted_hours.toFixed(1)} hours (SLA:{" "}
                    {selectedComplaint.sla_limit_hours.toFixed(1)}h)
                  </p>
                </div>
                <div className="border border-light-outline-variant rounded p-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Confidence
                  </span>
                  <div className="mt-1">
                    <ConfidenceChip
                      confidence={selectedComplaint.confidence}
                      needsReview={selectedComplaint.needs_review}
                      threshold={confidenceThreshold}
                    />
                  </div>
                </div>
              </div>

              {/* AI Reasoning */}
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                  AI Triage Reasoning
                </span>
                <p className="font-body text-body-sm text-light-on-surface">
                  {selectedComplaint.safety_rule
                    ? `${selectedComplaint.safety_rule}. Routed to ${selectedComplaint.recommended_office} regardless of ${selectedComplaint.confidence.toFixed(2)} confidence.`
                    : `Top weighted cues (${selectedComplaint.reasons
                        .map((r) => `"${r.feature}"`)
                        .join(", ")}) matched ${
                        selectedComplaint.recommended_office
                      } workflow.`}
                </p>
              </div>

              <ReviewActions
                complaint={selectedComplaint}
                submitting={submitting}
                enableShortcuts={false}
                compact
                onDecision={handleDecision}
              />
            </div>
          )}
        </aside>
      </section>
    </AppShell>
  );
}

export default function QueuePage() {
  return (
    <Suspense
      fallback={
        <AppShell title="GRIEVANCE TRIAGE WORKBENCH">
          <KpiSkeleton count={4} />
        </AppShell>
      }
    >
      <TriageWorkbenchInner />
    </Suspense>
  );
}
