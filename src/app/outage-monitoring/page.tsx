"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, MapPin, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { KpiTile } from "@/components/KpiTile";
import { OutageZoneMap } from "@/components/OutageZoneMap";
import { CardSkeleton } from "@/components/StateViews";
import { OutageClustersPanel } from "@/components/stage2/OutageClustersPanel";
import { listOutages } from "@/lib/api";
import type { OutageZone } from "@/lib/types";

export default function OperatorOutageMonitoringPage() {
  const [zones, setZones] = useState<OutageZone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listOutages()
      .then(setZones)
      .finally(() => setLoading(false));
  }, []);

  const safetyCount = zones.filter((z) => z.status === "SAFETY_ALERT").length;
  const outageCount = zones.filter((z) => z.status === "OUTAGE").length;
  const plannedCount = zones.filter((z) => z.status === "PLANNED").length;
  const totalAffected = zones.reduce((sum, z) => sum + z.affected_consumers, 0);

  return (
    <AppShell title="Outage Monitoring Map">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <KpiTile label="Safety Zones" value={safetyCount} valueTone="error" numberFont="mono" />
        <KpiTile label="Active Outages" value={outageCount} valueTone="warning" numberFont="mono" />
        <KpiTile label="Planned Windows" value={plannedCount} numberFont="mono" />
        <KpiTile label="Affected Consumers" value={totalAffected} numberFont="mono" />
      </div>

      {loading ? (
        <CardSkeleton lines={6} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8">
            <OutageZoneMap zones={zones} heightClass="h-[520px]" />
          </div>
          <aside className="lg:col-span-4 flex flex-col gap-gutter-sm">
            <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
              Active Zones ({zones.length})
            </h2>
            {zones.map((z) => (
              <article
                key={z.id}
                className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] uppercase font-semibold ${
                      z.status === "SAFETY_ALERT"
                        ? "bg-error text-on-error"
                        : z.status === "OUTAGE"
                          ? "bg-warning-container text-on-warning-container"
                          : "bg-info-container text-on-info-container"
                    }`}
                  >
                    {z.status === "SAFETY_ALERT" ? (
                      <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                    ) : null}
                    {z.status.replace("_", " ")}
                  </span>
                  <span className="font-mono text-[11px] text-on-surface-variant">{z.id}</span>
                </div>
                <p className="font-title text-label-lg text-on-surface flex items-start gap-1.5">
                  <MapPin className="w-4 h-4 text-error shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{z.area}</span>
                </p>
                <div className="flex items-center justify-between font-mono text-[11px] text-on-surface-variant pt-1 border-t border-outline-variant tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    {z.affected_consumers}
                  </span>
                  <span>ETA {z.eta_restore}</span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${z.lat},${z.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    Maps
                  </a>
                </div>
              </article>
            ))}
          </aside>
        </div>
      )}

      <OutageClustersPanel />
    </AppShell>
  );
}
