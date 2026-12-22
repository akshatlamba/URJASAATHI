"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, MapPin, Users } from "lucide-react";
import { OutageZoneMap } from "@/components/OutageZoneMap";
import { CardSkeleton } from "@/components/StateViews";
import { TechnicianShell } from "@/components/TechnicianShell";
import { listOutages } from "@/lib/api";
import type { OutageZone } from "@/lib/types";

export default function TechnicianMapPage() {
  const [zones, setZones] = useState<OutageZone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listOutages()
      .then(setZones)
      .finally(() => setLoading(false));
  }, []);

  return (
    <TechnicianShell title="Field Dispatch Map">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Active Field Zones
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Street &amp; satellite view with Google Maps navigation links
          </p>
        </div>
        {loading ? (
          <CardSkeleton lines={5} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <div className="lg:col-span-8">
              <OutageZoneMap zones={zones} heightClass="h-[420px] lg:h-[560px]" />
            </div>
            <aside className="lg:col-span-4 flex flex-col gap-2.5">
              <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                Field Zones ({zones.length})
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
                  <div className="flex items-center justify-between pt-2 border-t border-outline-variant font-mono text-[11px] text-on-surface-variant tabular-nums">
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
      </main>
    </TechnicianShell>
  );
}
