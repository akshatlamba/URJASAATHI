"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, ExternalLink, MapPin } from "lucide-react";
import { ConsumerShell } from "@/components/ConsumerShell";
import { OutageZoneMap } from "@/components/OutageZoneMap";
import { CardSkeleton } from "@/components/StateViews";
import { listOutages } from "@/lib/api";
import type { OutageZone } from "@/lib/types";

export default function ConsumerOutageMapPage() {
  const [zones, setZones] = useState<OutageZone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listOutages()
      .then(setZones)
      .finally(() => setLoading(false));
  }, []);

  return (
    <ConsumerShell title="Live Outage Map">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Affected Areas
            </h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              Tap any zone for restoration ETA or open in Google Maps
            </p>
          </div>
          <Link
            href="/interruptions"
            className="inline-flex items-center gap-1 min-h-9 px-3 rounded border border-outline-variant bg-surface-card font-label text-label-sm text-on-surface shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Calendar
          </Link>
        </div>

        {loading ? (
          <CardSkeleton lines={5} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
            <div className="lg:col-span-8">
              <OutageZoneMap zones={zones} heightClass="h-80 lg:h-[520px]" />
            </div>
            <div className="lg:col-span-4 flex flex-col gap-2.5">
              {zones.map((z) => (
                <article
                  key={z.id}
                  className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase font-semibold ${
                          z.status === "SAFETY_ALERT"
                            ? "bg-error text-on-error"
                            : z.status === "OUTAGE"
                              ? "bg-warning-container text-on-warning-container"
                              : "bg-info-container text-on-info-container"
                        }`}
                      >
                        {z.status.replace("_", " ")}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant">
                        {z.feeder}
                      </span>
                    </div>
                    <h2 className="font-title text-label-lg text-on-surface mt-1.5 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-error shrink-0" aria-hidden="true" />
                      <span className="truncate">{z.area}</span>
                    </h2>
                    <p className="font-mono text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
                      {z.affected_consumers} consumers • ETA {z.eta_restore}
                    </p>
                  </div>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${z.lat},${z.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 min-h-8 px-2.5 rounded border border-outline-variant bg-surface-container font-label text-[11px] text-primary shrink-0"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    Maps
                  </a>
                </article>
              ))}
            </div>
          </div>
        )}
      </main>
    </ConsumerShell>
  );
}
