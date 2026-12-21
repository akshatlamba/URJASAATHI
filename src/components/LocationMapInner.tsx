"use client";

import L from "leaflet";
import { useEffect, useRef } from "react";

export type MapLayerMode = "street" | "satellite";

interface LocationMapInnerProps {
  lat: number;
  lng: number;
  zoom?: number;
  layerMode: MapLayerMode;
  interactive?: boolean;
  onPinChange?: (lat: number, lng: number) => void;
  className?: string;
}

function createPinIcon(): L.DivIcon {
  return L.divIcon({
    className: "urjasathi-map-pin",
    iconSize: [34, 42],
    iconAnchor: [17, 40],
    popupAnchor: [0, -38],
    html: `
      <svg width="34" height="42" viewBox="0 0 34 42" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M17 1C8.716 1 2 7.716 2 16c0 10.6 15 25 15 25s15-14.4 15-25C32 7.716 25.284 1 17 1Z" fill="rgb(var(--color-safety-red))" stroke="rgb(var(--color-pure-white))" stroke-width="2.2"/>
        <circle cx="17" cy="16" r="5.5" fill="rgb(var(--color-pure-white))"/>
      </svg>
    `,
  });
}

function buildTileLayers(mode: MapLayerMode): L.TileLayer[] {
  if (mode === "satellite") {
    return [
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          attribution: "Imagery © Esri",
        }
      ),
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          opacity: 0.75,
        }
      ),
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          attribution: "Labels © Esri",
        }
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

export default function LocationMapInner({
  lat,
  lng,
  zoom = 16,
  layerMode,
  interactive = true,
  onPinChange,
  className = "h-56 w-full",
}: LocationMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const layersRef = useRef<L.TileLayer[]>([]);
  const onPinChangeRef = useRef(onPinChange);
  onPinChangeRef.current = onPinChange;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [lat, lng],
      zoom,
      zoomControl: true,
      scrollWheelZoom: interactive,
      attributionControl: true,
    });

    const layers = buildTileLayers(layerMode);
    layers.forEach((l) => l.addTo(map));
    layersRef.current = layers;

    const marker = L.marker([lat, lng], {
      icon: createPinIcon(),
      draggable: interactive,
      title: interactive ? "Drag to adjust complaint pin" : "Complaint location",
    }).addTo(map);

    if (interactive) {
      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        onPinChangeRef.current?.(pos.lat, pos.lng);
      });
      map.on("click", (evt: L.LeafletMouseEvent) => {
        marker.setLatLng(evt.latlng);
        onPinChangeRef.current?.(evt.latlng.lat, evt.latlng.lng);
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(el);

    // Ensure tiles size correctly after mount animation
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    return () => {
      window.clearTimeout(timer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      layersRef.current = [];
    };
    // Intentionally initialize once per mount; coordinate & layer updates handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update tile layer when Street / Satellite mode switches
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    layersRef.current.forEach((l) => map.removeLayer(l));
    const nextLayers = buildTileLayers(layerMode);
    nextLayers.forEach((l) => l.addTo(map));
    layersRef.current = nextLayers;
  }, [layerMode]);

  // Keep marker and map center in sync with props
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    const current = marker.getLatLng();
    if (Math.abs(current.lat - lat) > 1e-6 || Math.abs(current.lng - lng) > 1e-6) {
      marker.setLatLng([lat, lng]);
      map.setView([lat, lng], Math.max(map.getZoom(), zoom), { animate: true });
    }
  }, [lat, lng, zoom]);

  return (
    <div className={`urjasathi-leaflet-wrap relative ${className}`}>
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
