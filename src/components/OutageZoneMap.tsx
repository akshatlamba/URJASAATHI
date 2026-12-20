"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ExternalLink, Layers, Maximize2, X } from "lucide-react";
import type { OutageZone } from "@/lib/types";
import type { MapLayerMode } from "./LocationMapInner";

const DynamicOutageMap = dynamic(() => import("./OutageZoneMapInner"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-surface-container animate-pulse flex items-center justify-center font-mono text-label-sm text-on-surface-variant">
      Loading outage monitoring map...
    </div>
  ),
});

interface OutageZoneMapProps {
  zones: OutageZone[];
  heightClass?: string;
  onSelectZone?: (zone: OutageZone) => void;
}

export function OutageZoneMap({
  zones,
  heightClass = "h-72",
  onSelectZone,
}: OutageZoneMapProps) {
  const [layerMode, setLayerMode] = useState<MapLayerMode>("street");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  const primary = zones[0];
  const gmapsUrl = primary
    ? `https://www.google.com/maps/search/?api=1&query=${primary.lat},${primary.lng}`
    : "https://www.google.com/maps";

  return (
    <>
      <div className="rounded-md overflow-hidden border border-outline-variant bg-surface-card">
        <div className={`relative ${heightClass} w-full`}>
          <DynamicOutageMap
            zones={zones}
            layerMode={layerMode}
            onSelectZone={onSelectZone}
            className="w-full h-full"
          />

          <div className="absolute top-2.5 right-2.5 z-[400] flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setLayerMode((m) => (m === "street" ? "satellite" : "street"))}
              className="inline-flex items-center gap-1 min-h-8 px-2.5 py-1 rounded bg-surface-card/95 border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-high"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{layerMode === "street" ? "Satellite" : "Street"}</span>
            </button>
            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Maximize outage map"
              className="inline-flex items-center gap-1 min-h-8 px-2.5 py-1 rounded bg-surface-card/95 border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container-high"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Maximize</span>
            </button>
          </div>

          <div className="absolute bottom-2.5 left-2.5 z-[400] flex flex-wrap items-center gap-2 px-2.5 py-1.5 rounded bg-surface-card/95 border border-outline-variant font-mono text-[11px] text-on-surface">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-error" /> Safety
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-warning" /> Outage
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" /> Planned
            </span>
          </div>
        </div>

        <div className="px-gutter-md py-gutter-sm border-t border-outline-variant flex items-center justify-between gap-gutter-sm bg-surface-card">
          <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
            {zones.length} active zone{zones.length === 1 ? "" : "s"} plotted
          </span>
          <a
            href={gmapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open in Google Maps</span>
          </a>
        </div>
      </div>

      {expanded ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded outage map"
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md bg-dark-charcoal/70"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpanded(false);
          }}
        >
          <div className="w-full max-w-6xl bg-surface-card border border-outline-variant rounded-md overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-gutter-lg py-gutter-md border-b border-outline-variant flex items-center justify-between gap-gutter-sm">
              <h3 className="font-headline text-title-md text-on-surface">
                Live Outage &amp; Safety Zone Map
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLayerMode((m) => (m === "street" ? "satellite" : "street"))}
                  className="inline-flex items-center gap-1 min-h-9 px-3 rounded border border-outline-variant bg-surface-container text-on-surface font-label text-label-sm"
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{layerMode === "street" ? "Satellite" : "Street"}</span>
                </button>
                <a
                  href={gmapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 min-h-9 px-3 rounded bg-primary text-on-primary font-label text-label-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Google Maps</span>
                </a>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Close expanded outage map"
                  className="w-9 h-9 rounded border border-outline-variant flex items-center justify-center text-on-surface hover:bg-surface-container-high"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="h-[72vh] w-full">
              <DynamicOutageMap
                zones={zones}
                layerMode={layerMode}
                onSelectZone={onSelectZone}
                className="w-full h-full"
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
