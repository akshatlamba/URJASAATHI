"use client";

import Link from "next/link";
import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Edit3, Search } from "lucide-react";
import { AdminGovernanceShell } from "@/components/AdminGovernanceShell";
import { EmptyState, ErrorState, TableSkeleton } from "@/components/StateViews";
import { getAuditLog, USE_MOCKS } from "@/lib/api";
import { useGrievanceStore } from "@/lib/store";
import type { AuditLogEntry } from "@/lib/types";

function DecisionPill({ decision }: { decision: AuditLogEntry["final_decision"] }) {
  if (decision === "Escalated") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-error text-light-on-error font-label text-label-sm uppercase whitespace-nowrap">
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
        <span>Escalated</span>
      </span>
    );
  }
  if (decision === "Corrected") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-warning-container text-light-on-warning-container border border-light-warning font-label text-label-sm uppercase whitespace-nowrap">
        <Edit3 className="w-3 h-3" aria-hidden="true" />
        <span>Corrected</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-light-success-container text-light-on-success-container border border-light-success font-label text-label-sm uppercase whitespace-nowrap">
      <Check className="w-3 h-3" aria-hidden="true" />
      <span>Accepted</span>
    </span>
  );
}

export default function AdminAuditPage() {
  const storeAuditLog = useGrievanceStore((s) => s.auditLog);

  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [decisionFilter, setDecisionFilter] = useState("all");
  const [changedFilter, setChangedFilter] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadAudit = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await getAuditLog();
      setEntries(rows);
      if (rows.length > 0) setExpandedId(rows[0].id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load audit log."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAudit();
  }, [loadAudit]);

  useEffect(() => {
    if (USE_MOCKS && !loading) {
      setEntries(storeAuditLog);
    }
  }, [storeAuditLog, loading]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((r) => {
      if (decisionFilter !== "all" && r.final_decision !== decisionFilter)
        return false;
      if (changedFilter === "Yes" && !r.changed) return false;
      if (
        q &&
        !r.complaint_id.toLowerCase().includes(q) &&
        !r.reviewer.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, search, decisionFilter, changedFilter]);

  return (
    <AdminGovernanceShell>
      <section aria-label="Audit log" className="flex flex-col gap-gutter-lg">
        {/* Search & Filter Bar */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search
              className="w-[15px] h-[15px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search DEMO ID or reviewer..."
              aria-label="Search audit log"
              className="w-full min-h-10 pl-9 pr-3 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <select
              aria-label="Filter by final decision"
              value={decisionFilter}
              onChange={(e) => setDecisionFilter(e.target.value)}
              className="min-h-10 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm"
            >
              <option value="all">All Decisions</option>
              <option value="Accepted">Accepted</option>
              <option value="Corrected">Corrected</option>
              <option value="Escalated">Escalated</option>
            </select>
            <select
              aria-label="Filter by changed flag"
              value={changedFilter}
              onChange={(e) => setChangedFilter(e.target.value)}
              className="min-h-10 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-body text-body-sm"
            >
              <option value="all">All Rows</option>
              <option value="Yes">Changed Only</option>
            </select>
          </div>
        </div>

        {/* Audit Table */}
        {loading ? (
          <TableSkeleton rows={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadAudit()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No audit entries match your filter"
            description="Adjust decision or reviewer filters to inspect recorded triage actions."
            actionLabel="Reset filters"
            onAction={() => {
              setSearch("");
              setDecisionFilter("all");
              setChangedFilter("all");
            }}
          />
        ) : (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant sticky top-0 z-10">
                  <tr>
                    {[
                      "Timestamp",
                      "Complaint ID",
                      "AI Prediction",
                      "Model Ver.",
                      "Reviewer",
                      "Final Decision",
                      "Changed?",
                      "Diff",
                    ].map((hdr) => (
                      <th key={hdr} scope="col" className="px-2.5 py-2.5">
                        <span className="font-label text-[11px] uppercase text-light-on-surface-variant whitespace-nowrap">
                          {hdr}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filtered.map((r) => {
                    const isExpanded = expandedId === r.id;
                    return (
                      <Fragment key={r.id}>
                        <tr className="bg-light-surface-container-lowest hover:bg-light-surface-container-low transition-colors duration-state-change">
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                              {r.timestamp}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <Link
                              href={`/complaints/${encodeURIComponent(r.complaint_id)}`}
                              className="font-mono text-[12px] text-light-on-surface tabular-nums hover:underline"
                            >
                              {r.complaint_id}
                            </Link>
                          </td>
                          <td className="px-2.5 py-2.5 min-w-[130px] max-w-[180px]">
                            <span className="font-body text-[12px] leading-snug text-light-on-surface">
                              {r.ai_prediction}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <span className="font-mono text-[11px] text-light-on-surface-variant">
                              {r.model_version}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <span className="font-body text-[12px] text-light-on-surface">
                              {r.reviewer}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <DecisionPill decision={r.final_decision} />
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <span
                              className={`font-mono text-[11px] ${
                                r.changed
                                  ? "text-light-on-warning-container"
                                  : "text-light-on-surface-variant"
                              }`}
                            >
                              {r.changed ? "Yes" : "No"}
                            </span>
                          </td>
                          <td className="px-2.5 py-2.5 whitespace-nowrap">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedId((prev) =>
                                  prev === r.id ? null : r.id
                                )
                              }
                              className="inline-flex items-center gap-gutter-xs min-h-8 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-[11px] hover:bg-light-surface-container-low whitespace-nowrap"
                            >
                              {isExpanded ? "Hide" : "Diff"}
                            </button>
                          </td>
                        </tr>
                        {isExpanded ? (
                          <tr className="bg-light-surface-container-low">
                            <td colSpan={8} className="px-gutter-lg py-gutter-md">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                                <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md">
                                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                                    Before (AI Prediction)
                                  </span>
                                  <p className="font-body text-body-sm text-light-on-surface mt-gutter-xs">
                                    {r.before}
                                  </p>
                                </div>
                                <div className="bg-light-surface-container-lowest border border-light-primary rounded p-gutter-md">
                                  <span className="font-label text-label-sm uppercase text-light-on-surface">
                                    After (Human Decision)
                                  </span>
                                  <p className="font-body text-body-sm text-light-on-surface mt-gutter-xs">
                                    {r.after}
                                  </p>
                                </div>
                              </div>
                            </td>
                          </tr>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </AdminGovernanceShell>
  );
}
