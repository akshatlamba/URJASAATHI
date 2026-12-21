"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";
import type { OutageZone } from "@/lib/types";
import type { MapLayerMode } from "./LocationMapInner";

interface OutageZoneMapInnerProps {
  zones: OutageZone[];
  layerMode: MapLayerMode;
  className?: string;
  onSelectZone?: (zone: OutageZone) => void;
}

function buildTileLayers(mode: MapLayerMode): L.TileLayer[] {
  if (mode === "satellite") {
    return [
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 19, attribution: "Imagery © Esri" }
      ),
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 19, opacity: 0.75 }
      ),
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 19, attribution: "Labels © Esri" }
      ),
    ];
  }
  return [
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap contributors",
    }),
  ];
}

function getZoneTokenColor(status: OutageZone["status"]): string {
  const rootStyle = getComputedStyle(document.documentElement);
  const varName =
    status === "SAFETY_ALERT"
      ? "--color-error"
      : status === "OUTAGE"
        ? "--color-warning"
        : "--color-primary";
  const triplet = rootStyle.getPropertyValue(varName).trim() || "0 95 175";
  return `rgb(${triplet})`;
}

export default function OutageZoneMapInner({
  zones,
  layerMode,
  className = "w-full h-80",
  onSelectZone,
}: OutageZoneMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layersRef = useRef<L.TileLayer[]>([]);
  const overlayRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectZone);
  onSelectRef.current = onSelectZone;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const first = zones[0];
    const map = L.map(el, {
      center: [first?.lat ?? 28.9845, first?.lng ?? 77.0189],
      zoom: 13,
      zoomControl: true,
    });

    const layers = buildTileLayers(layerMode);
    layers.forEach((l) => l.addTo(map));
    layersRef.current = layers;

    const group = L.layerGroup().addTo(map);
    overlayRef.current = group;
    mapRef.current = map;

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    const t = window.setTimeout(() => map.invalidateSize(), 120);

    return () => {
      window.clearTimeout(t);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
      layersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    layersRef.current.forEach((l) => map.removeLayer(l));
    const next = buildTileLayers(layerMode);
    next.forEach((l) => l.addTo(map));
    layersRef.current = next;
  }, [layerMode]);

  useEffect(() => {
    const map = mapRef.current;
    const group = overlayRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    zones.forEach((zone) => {
      const color = getZoneTokenColor(zone.status);
      const circle = L.circle([zone.lat, zone.lng], {
        radius: zone.radius_m,
        color,
        weight: 2,
        fillColor: color,
        fillOpacity: zone.status === "SAFETY_ALERT" ? 0.25 : 0.16,
      });
      const marker = L.circleMarker([zone.lat, zone.lng], {
        radius: 6,
        color: "white",
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      });
      const label =
        zone.status === "SAFETY_ALERT"
          ? "SAFETY ALERT"
          : zone.status === "OUTAGE"
            ? "ACTIVE OUTAGE"
            : "PLANNED";
      const gmaps = `https://www.google.com/maps/search/?api=1&query=${zone.lat},${zone.lng}`;
      const popupHtml = `
        <div style="min-width:190px;font-family:var(--font-inter),sans-serif;">
          <div style="font-size:10px;font-weight:700;letter-spacing:.06em;color:${color};margin-bottom:2px;">${label}</div>
          <div style="font-size:13px;font-weight:600;margin-bottom:2px;">${zone.area}</div>
          <div style="font-size:11px;opacity:.78;margin-bottom:6px;">${zone.feeder} · ${zone.affected_consumers} consumers · ETA ${zone.eta_restore}</div>
          <a href="${gmaps}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:600;color:${color};text-decoration:underline;">Open in Google Maps ↗</a>
        </div>
      `;
      circle.bindPopup(popupHtml);
      marker.bindPopup(popupHtml);
      circle.on("click", () => onSelectRef.current?.(zone));
      marker.on("click", () => onSelectRef.current?.(zone));
      circle.addTo(group);
      marker.addTo(group);
      bounds.push([zone.lat, zone.lng]);
    });

    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 14 });
    }
  }, [zones]);

  return (
    <div className={`urjasathi-leaflet-wrap relative ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
