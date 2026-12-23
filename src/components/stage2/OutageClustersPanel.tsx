"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Clock, Layers } from "lucide-react";
import {
  getOutageClusters,
  getSlaSummary,
  reviewOutageCluster,
  type OutageClusterItem,
  type SlaSummaryResponse,
} from "@/lib/api";

export function OutageClustersPanel() {
  const [clusters, setClusters] = useState<OutageClusterItem[]>([]);
  const [sla, setSla] = useState<SlaSummaryResponse | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [clRes, slaRes] = await Promise.all([
        getOutageClusters(),
        getSlaSummary(),
      ]);
      setClusters(clRes.clusters);
      setSla(slaRes);
    } catch {
      // Keep page resilient if unauthorized
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleReview = async (
    clusterId: string,
    decision: "CONFIRMED" | "DISMISSED" | "NEEDS_FIELD_CHECK"
  ) => {
    setBusyKey(clusterId);
    try {
      await reviewOutageCluster({ item_key: clusterId, decision });
      await loadData();
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* Statistical Outage Clusters */}
      <div className="lg:col-span-8 bg-surface-card border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
              Statistical Outage Clusters ({clusters.length})
            </h2>
          </div>
          <span className="font-mono text-[10px] text-on-surface-variant">
            Pattern candidates — not proof of confirmed outage
          </span>
        </div>

        {clusters.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant border border-dashed border-outline-variant rounded p-3">
            No multi-complaint clusters detected in the active window.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-sm">
            {clusters.map((cl) => (
              <article
                key={cl.cluster_id}
                className="rounded border border-outline-variant bg-surface-container p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-label-lg text-on-surface truncate">
                    {cl.feeder}
                  </span>
                  <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-info-container text-on-info-container tabular-nums shrink-0">
                    {Math.round(cl.statistical_confidence * 100)}% conf
                  </span>
                </div>
                <p className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                  {cl.member_count} complaints ({cl.member_ids.join(", ")})
                  {cl.safety_flagged_count > 0 ? ` • ${cl.safety_flagged_count} safety` : ""}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-outline-variant">
                  {cl.review_status ? (
                    <span className="font-mono text-[10px] text-success">
                      Reviewed: {cl.review_status.decision} ({cl.review_status.reviewer})
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busyKey === cl.cluster_id}
                        onClick={() => void handleReview(cl.cluster_id, "NEEDS_FIELD_CHECK")}
                        className="px-2 py-1 rounded border border-outline-variant text-[11px] text-on-surface hover:bg-surface-container-high disabled:opacity-60"
                      >
                        Field Check
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === cl.cluster_id}
                        onClick={() => void handleReview(cl.cluster_id, "CONFIRMED")}
                        className="px-2 py-1 rounded bg-primary text-on-primary text-[11px] disabled:opacity-60"
                      >
                        Confirm Outage
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === cl.cluster_id}
                        onClick={() => void handleReview(cl.cluster_id, "DISMISSED")}
                        className="px-2 py-1 rounded border border-outline-variant text-[11px] text-on-surface-variant disabled:opacity-60"
                      >
                        Dismiss
                      </button>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* SLA Monitoring: Confirmed vs Predicted Risk */}
      <aside className="lg:col-span-4 bg-surface-card border border-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
            SLA Status Summary
          </h2>
        </div>

        {sla ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-body-sm py-1.5 border-b border-outline-variant">
              <span className="text-on-surface-variant">Confirmed Elapsed Breach</span>
              <span className="font-mono font-semibold text-error tabular-nums inline-flex items-center gap-1">
                {sla.confirmed_breached_count > 0 ? <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> : null}
                {sla.confirmed_breached_count}
              </span>
            </div>
            <div className="flex items-center justify-between text-body-sm py-1.5 border-b border-outline-variant">
              <span className="text-on-surface-variant">Approaching Deadline</span>
              <span className="font-mono font-semibold text-warning tabular-nums">
                {sla.approaching_deadline_count}
              </span>
            </div>
            <div className="flex items-center justify-between text-body-sm py-1.5 border-b border-outline-variant">
              <span className="text-on-surface-variant">AI-Predicted High Risk</span>
              <span className="font-mono font-semibold text-primary tabular-nums">
                {sla.predicted_high_risk_count}
              </span>
            </div>
            <div className="flex items-center justify-between text-body-sm py-1.5">
              <span className="text-on-surface-variant">Within SLA</span>
              <span className="font-mono font-semibold text-success tabular-nums">
                {sla.within_sla_count}
              </span>
            </div>
            <p className="text-[10px] text-on-surface-variant pt-1">
              {sla.disclaimer}
            </p>
          </div>
        ) : (
          <p className="text-body-sm text-on-surface-variant">Loading SLA summary...</p>
        )}
      </aside>
    </section>
  );
}
