"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flag,
  MapPin,
  Send,
  Shield,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  CardSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/StateViews";
import { dismissSafetyAlert, listComplaints, submitReview } from "@/lib/api";
import { formatWaitingDuration, sortComplaints } from "@/lib/sorting";
import { useGrievanceStore } from "@/lib/store";
import type { Complaint } from "@/lib/types";

export default function SafetyAlertsPage() {
  const storeComplaints = useGrievanceStore((s) => s.complaints);
  const lastSafetyPulseAt = useGrievanceStore((s) => s.lastSafetyPulseAt);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"active" | "dispatched" | "all">("active");
  const [areaFilter, setAreaFilter] = useState<string>("all");
  const [timeWindow, setTimeWindow] = useState<string>("1h");
  const [falseAlarmOpen, setFalseAlarmOpen] = useState<Record<string, boolean>>({});
  const [falseAlarmReason, setFalseAlarmReason] = useState<Record<string, string>>({});
  const [cardMessage, setCardMessage] = useState<Record<string, string>>({});
  const [pulse, setPulse] = useState(false);

  const loadSafety = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listComplaints();
      setComplaints(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load safety alerts."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSafety();
  }, [loadSafety]);

  useEffect(() => {
    if (loading) return;
    setComplaints(sortComplaints(storeComplaints));
  }, [storeComplaints, loading]);

  useEffect(() => {
    if (!lastSafetyPulseAt) return;
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 3000);
    return () => clearTimeout(t);
  }, [lastSafetyPulseAt]);

  const safetyAlerts = useMemo(
    () => complaints.filter((c) => c.safety_flag),
    [complaints]
  );

  const activeCount = useMemo(
    () => safetyAlerts.filter((c) => c.status !== "RESOLVED").length,
    [safetyAlerts]
  );

  const filteredAlerts = useMemo(() => {
    return safetyAlerts.filter((c) => {
      if (statusFilter === "active" && c.status !== "OPEN") return false;
      if (statusFilter === "dispatched" && c.status !== "IN_PROGRESS")
        return false;
      if (areaFilter !== "all" && c.recommended_office !== areaFilter)
        return false;
      return true;
    });
  }, [safetyAlerts, statusFilter, areaFilter]);

  const areaOptions = useMemo(() => {
    const set = new Set(safetyAlerts.map((c) => c.recommended_office));
    return Array.from(set);
  }, [safetyAlerts]);

  const handleDispatch = async (c: Complaint) => {
    await submitReview({
      complaint_id: c.id,
      action: "ACCEPT",
      comment: `Dispatched ${c.nearest_unit ?? c.recommended_office}`,
    });
    setCardMessage((prev) => ({
      ...prev,
      [c.id]: `Dispatched ${c.nearest_unit ?? c.recommended_office} to ${c.id}.`,
    }));
  };

  const handleEscalate = async (c: Complaint) => {
    await submitReview({
      complaint_id: c.id,
      action: "ESCALATE",
      priority: "URGENT",
      comment: `Escalated ${c.id} to Safety Supervisor`,
    });
    setCardMessage((prev) => ({
      ...prev,
      [c.id]: `Escalated ${c.id} to ${c.recommended_office} Safety Supervisor.`,
    }));
  };

  const handleFalseAlarm = async (c: Complaint) => {
    const reason = (falseAlarmReason[c.id] ?? "").trim();
    if (!reason) return;
    await dismissSafetyAlert(c.id, reason);
    setFalseAlarmOpen((prev) => ({ ...prev, [c.id]: false }));
    setCardMessage((prev) => ({
      ...prev,
      [c.id]: `Marked ${c.id} as false alarm. Reason logged: "${reason}"`,
    }));
  };

  return (
    <AppShell
      title="SAFETY ALERTS"
      titleBadge={
        <span
          className={`inline-flex items-center gap-gutter-sm px-gutter-md py-1 rounded bg-light-error text-light-on-error ${
            pulse ? "animate-safety-pulse" : ""
          }`}
        >
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-light-on-error opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-light-on-error" />
          </span>
          <span className="font-mono text-label-sm uppercase tabular-nums">
            {activeCount} ACTIVE
          </span>
        </span>
      }
      illustrativePosition="right"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left 9 cols: Hazard Card List */}
        <section
          aria-label="Active electrical safety hazards"
          className="lg:col-span-9 flex flex-col gap-gutter-lg"
        >
          {loading ? (
            <>
              <CardSkeleton lines={5} />
              <CardSkeleton lines={5} />
            </>
          ) : error ? (
            <ErrorState message={error} onRetry={() => void loadSafety()} />
          ) : filteredAlerts.length === 0 ? (
            <EmptyState
              title="No safety alerts. Last one cleared 2h 14m ago"
              description="All feeders in this filter view are operating within normal safety parameters."
              actionLabel="Show active hazards"
              onAction={() => {
                setStatusFilter("active");
                setAreaFilter("all");
              }}
            />
          ) : (
            filteredAlerts.map((c) => {
              const waiting = formatWaitingDuration(c.submitted_at);
              const isFalseOpen = Boolean(falseAlarmOpen[c.id]);
              const feedback = cardMessage[c.id];

              return (
                <article
                  key={c.id}
                  className="bg-light-surface-container-lowest border border-light-error border-l-[3px] border-l-light-error rounded p-gutter-xl flex flex-col gap-gutter-lg"
                >
                  <header className="flex flex-wrap items-start justify-between gap-gutter-md">
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <Link
                          href={`/complaints/${encodeURIComponent(c.id)}`}
                          className="font-mono text-headline-lg text-light-error tabular-nums hover:underline"
                        >
                          {c.id}
                        </Link>
                        <span className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded bg-light-error text-light-on-error">
                          <AlertTriangle className="w-[13px] h-[13px]" aria-hidden="true" />
                          <span className="font-label text-label-sm uppercase">
                            {c.confidence < 0.75 ? "CRITICAL HAZARD" : "URGENT HAZARD"}
                          </span>
                        </span>
                      </div>
                      <h2 className="font-headline text-headline-md text-light-on-surface">
                        {c.text}
                      </h2>
                    </div>

                    <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-light-error-container border border-light-error text-light-on-error-container">
                      <Clock className="w-[15px] h-[15px]" aria-hidden="true" />
                      <span className="font-mono text-mono-md tabular-nums">
                        Waiting {waiting}
                      </span>
                    </div>
                  </header>

                  {/* Triggered Rule */}
                  <div className="bg-light-error-container border border-light-error rounded p-gutter-md flex items-center gap-gutter-sm">
                    <Shield
                      className="w-4 h-4 text-light-error shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-mono-md text-light-on-error-container">
                      {c.safety_rule ??
                        `Rule: ${c.reasons.map((r) => r.feature).join(" + ")}`}
                    </span>
                  </div>

                  {/* Location Mini Schematic + Nearest Field Unit */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg items-stretch">
                    <div className="md:col-span-7 rounded border border-light-outline-variant overflow-hidden bg-light-surface flex flex-col">
                      <div className="h-28 bg-light-surface-container-lowest relative flex items-center justify-center">
                        <svg
                          viewBox="0 0 360 110"
                          className="w-full h-full"
                          role="img"
                          aria-label={`Feeder map for ${c.id}`}
                        >
                          <path
                            d="M 20 82 L 130 56 L 210 48 L 340 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeDasharray="5 4"
                            className="text-light-secondary"
                          />
                          <circle cx="180" cy="52" r="18" className="fill-light-error/15" />
                          <circle cx="180" cy="52" r="6" className="fill-light-error" />
                          <circle cx="180" cy="52" r="2.5" className="fill-pure-white" />
                        </svg>
                        <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                          {c.feeder ?? c.recommended_office}
                        </span>
                      </div>
                      <div className="px-gutter-md py-gutter-sm flex items-center gap-gutter-xs bg-light-surface-container-lowest border-t border-light-outline-variant">
                        <MapPin
                          className="w-[15px] h-[15px] text-light-error shrink-0"
                          aria-hidden="true"
                        />
                        <span className="font-body text-body-sm text-light-on-surface">
                          {c.location?.label ?? c.recommended_office}
                        </span>
                      </div>
                    </div>

                    <div className="md:col-span-5 bg-light-surface-container-low border border-light-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-sm">
                      <div className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                          Nearest Field Unit
                        </span>
                        <p className="font-title text-title-md text-light-on-surface">
                          {c.nearest_unit ?? `${c.recommended_office} Unit A`}
                        </p>
                        <p className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                          {(c.distance_km ?? 1.2).toFixed(1)} km away • ETA{" "}
                          {c.eta_mins ?? 8} mins
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-light-on-success-container">
                        <CheckCircle2 className="w-[15px] h-[15px]" aria-hidden="true" />
                        <span className="font-label text-label-sm">
                          Crew available on standby
                        </span>
                      </div>
                    </div>
                  </div>

                  {feedback ? (
                    <div
                      role="status"
                      className="rounded p-gutter-md bg-light-success-container border border-light-success text-light-on-success-container font-label text-label-sm"
                    >
                      {feedback}
                    </div>
                  ) : null}

                  {isFalseOpen ? (
                    <div className="bg-light-warning-container border border-light-warning rounded p-gutter-md flex flex-col gap-gutter-sm">
                      <label
                        htmlFor={`reason-${c.id}`}
                        className="font-label text-label-sm text-light-on-warning-container"
                      >
                        Reason required to mark {c.id} as false alarm
                      </label>
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <input
                          id={`reason-${c.id}`}
                          type="text"
                          value={falseAlarmReason[c.id] ?? ""}
                          onChange={(e) =>
                            setFalseAlarmReason((prev) => ({
                              ...prev,
                              [c.id]: e.target.value,
                            }))
                          }
                          placeholder="e.g. Duplicate report; crew confirmed no hazard..."
                          className="flex-1 min-w-[200px] min-h-10 px-gutter-md py-1.5 rounded border border-light-outline bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm"
                        />
                        <button
                          type="button"
                          onClick={() => void handleFalseAlarm(c)}
                          className="min-h-10 px-gutter-md py-gutter-xs rounded bg-light-secondary text-light-on-secondary font-label text-label-sm"
                        >
                          Confirm False Alarm
                        </button>
                      </div>
                    </div>
                  ) : null}

                  <footer className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => void handleDispatch(c)}
                      className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:opacity-90 transition-opacity duration-state-change"
                    >
                      <Send className="w-4 h-4" aria-hidden="true" />
                      <span className="font-label text-label-lg">
                        Dispatch / Assign
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleEscalate(c)}
                      className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-error text-light-on-error hover:opacity-90 transition-opacity duration-state-change"
                    >
                      <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                      <span className="font-label text-label-lg">
                        Escalate to supervisor
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFalseAlarmOpen((prev) => ({
                          ...prev,
                          [c.id]: !prev[c.id],
                        }))
                      }
                      className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-lg py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                    >
                      <Flag className="w-4 h-4" aria-hidden="true" />
                      <span className="font-label text-label-lg">
                        Mark as false alarm
                      </span>
                    </button>
                  </footer>
                </article>
              );
            })
          )}
        </section>

        {/* Right 3 cols: Filter Panel */}
        <aside
          aria-label="Filter safety alerts"
          className="lg:col-span-3 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-lg"
        >
          <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
            FILTER ALERTS
          </h2>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              Status
            </span>
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "active" | "dispatched" | "all")
              }
              className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
            >
              <option value="active">
                Active &amp; Unassigned ({safetyAlerts.filter((c) => c.status === "OPEN").length})
              </option>
              <option value="dispatched">
                Dispatched ({safetyAlerts.filter((c) => c.status === "IN_PROGRESS").length})
              </option>
              <option value="all">All Hazards ({safetyAlerts.length})</option>
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              Sub-Division / Feeder
            </span>
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
            >
              <option value="all">All Sub-Divisions</option>
              {areaOptions.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              Time Window
            </span>
            <select
              value={timeWindow}
              onChange={(e) => setTimeWindow(e.target.value)}
              className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
            >
              <option value="1h">Last 1 hour</option>
              <option value="4h">Last 4 hours</option>
              <option value="shift">Today (Shift A)</option>
            </select>
          </label>

          <div className="pt-gutter-md border-t border-light-outline-variant flex items-start gap-gutter-xs text-light-on-surface-variant">
            <Shield
              className="w-4 h-4 text-light-secondary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="font-body text-body-sm">
              Hazards are pinned to the top regardless of confidence score.
            </p>
          </div>
        </aside>
      </div>

      {/* Footer Note */}
      <footer className="pt-gutter-md border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-md text-light-on-surface-variant">
        <div className="flex items-center gap-gutter-xs">
          <Shield className="w-4 h-4 text-light-error" aria-hidden="true" />
          <span className="font-label text-label-lg text-light-on-surface">
            Safety rules override model confidence.
          </span>
        </div>
        <span className="font-mono text-label-sm text-light-on-surface-variant">
          URJASATHI • SAFETY SOP-01
        </span>
      </footer>
    </AppShell>
  );
}
