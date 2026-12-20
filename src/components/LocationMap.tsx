"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Navigation,
  Search,
  X,
} from "lucide-react";
import type { MapLayerMode } from "./LocationMapInner";

const DynamicLeafletMap = dynamic(() => import("./LocationMapInner"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-light-surface-container-low animate-pulse flex items-center justify-center font-mono text-label-sm text-light-on-surface-variant">
      Loading high-resolution map...
    </div>
  ),
});

interface GeocodeResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export interface LocationMapProps {
  lat: number;
  lng: number;
  label: string;
  feeder?: string;
  interactive?: boolean;
  heightClass?: string;
  onLocationChange?: (next: { lat: number; lng: number; label: string }) => void;
  onLocateClick?: () => void;
  locating?: boolean;
}

export function buildGoogleMapsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { Accept: "application/json" } }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const addr = data.address;
    if (addr) {
      const parts = [
        addr.road || addr.neighbourhood || addr.suburb,
        addr.city_district || addr.city || addr.town || addr.village,
        addr.state,
      ].filter(Boolean);
      if (parts.length > 0) return parts.join(", ");
    }
    if (data.display_name) {
      return data.display_name.split(",").slice(0, 3).join(",").trim();
    }
    return null;
  } catch {
    return null;
  }
}

export function LocationMap({
  lat,
  lng,
  label,
  feeder,
  interactive = true,
  heightClass = "h-56",
  onLocationChange,
  onLocateClick,
  locating = false,
}: LocationMapProps) {
  const [layerMode, setLayerMode] = useState<MapLayerMode>("street");
  const [expanded, setExpanded] = useState(false);
  const [resolvingAddress, setResolvingAddress] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<GeocodeResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  const coordsText = `${lat.toFixed(5)}° N, ${lng.toFixed(5)}° E`;
  const googleMapsUrl = buildGoogleMapsUrl(lat, lng);

  const handlePinChange = useCallback(
    async (nextLat: number, nextLng: number) => {
      if (!onLocationChange) return;
      onLocationChange({ lat: nextLat, lng: nextLng, label });
      setResolvingAddress(true);
      const resolved = await reverseGeocode(nextLat, nextLng);
      setResolvingAddress(false);
      if (resolved) {
        onLocationChange({ lat: nextLat, lng: nextLng, label: resolved });
      }
    },
    [label, onLocationChange]
  );

  const handleSearch = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(q)}&limit=5&countrycodes=in`,
        { headers: { Accept: "application/json" } }
      );
      if (!res.ok) throw new Error("Search unavailable");
      const items = (await res.json()) as GeocodeResult[];
      if (items.length === 0) {
        setSearchError("No matching location found. Try a nearby landmark or city.");
      } else {
        setSearchResults(items);
      }
    } catch {
      setSearchError("Could not reach geocoding service. You can still drag the pin.");
    } finally {
      setSearching(false);
    }
  }, [searchQuery]);

  const handlePickResult = useCallback(
    (item: GeocodeResult) => {
      const nextLat = parseFloat(item.lat);
      const nextLng = parseFloat(item.lon);
      if (!Number.isFinite(nextLat) || !Number.isFinite(nextLng)) return;
      const shortLabel = item.display_name.split(",").slice(0, 3).join(",").trim();
      onLocationChange?.({ lat: nextLat, lng: nextLng, label: shortLabel });
      setSearchResults([]);
      setSearchQuery(shortLabel);
    },
    [onLocationChange]
  );

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  return (
    <>
      <div className="rounded overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
        <div className={`relative ${heightClass} w-full`}>
          <DynamicLeafletMap
            lat={lat}
            lng={lng}
            zoom={16}
            layerMode={layerMode}
            interactive={interactive}
            onPinChange={interactive ? (a, b) => void handlePinChange(a, b) : undefined}
            className="w-full h-full"
          />

          {/* Top-right floating map controls */}
          <div className="absolute top-2 right-2 z-[400] flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setLayerMode((m) => (m === "street" ? "satellite" : "street"))
              }
              aria-label={`Switch to ${layerMode === "street" ? "satellite" : "street"} view`}
              className="inline-flex items-center gap-1 min-h-8 px-2 py-1 rounded bg-light-surface-container-lowest/95 border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm"
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{layerMode === "street" ? "Satellite" : "Street"}</span>
            </button>

            <button
              type="button"
              onClick={() => setExpanded(true)}
              aria-label="Maximize map"
              title="Maximize map"
              className="inline-flex items-center gap-1 min-h-8 px-2 py-1 rounded bg-light-surface-container-lowest/95 border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm"
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Maximize</span>
            </button>
          </div>

          {feeder ? (
            <span className="absolute bottom-2 left-2 z-[400] px-2 py-0.5 rounded bg-light-surface-container-lowest/95 border border-light-outline-variant font-mono text-label-sm text-light-on-surface">
              {feeder}
            </span>
          ) : null}
        </div>

        {/* Footer bar with address, coords, and Google Maps link */}
        <div className="px-gutter-md py-gutter-sm bg-light-surface-container-lowest border-t border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-start gap-1.5 min-w-0 flex-1">
            <MapPin
              className="w-[15px] h-[15px] text-light-error shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="min-w-0 flex flex-col">
              <span className="font-body text-body-sm text-light-on-surface truncate">
                {resolvingAddress ? "Resolving address..." : label}
              </span>
              <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                {coordsText}
                {interactive ? " • Tap or drag pin to adjust" : ""}
              </span>
            </div>
          </div>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 min-h-8 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-label text-label-sm shrink-0 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open in Google Maps</span>
          </a>
        </div>
      </div>

      {/* Maximized Map Modal */}
      {expanded ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded location map"
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-md sm:p-gutter-xl bg-light-secondary/60"
          onClick={(e) => {
            if (e.target === e.currentTarget) setExpanded(false);
          }}
        >
          <div className="w-full max-w-5xl bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="min-w-0">
                <h3 className="font-headline text-title-md text-light-on-surface">
                  {interactive ? "Pin Exact Fault Location" : "Location Map View"}
                </h3>
                <p className="font-mono text-label-sm text-light-on-surface-variant tabular-nums truncate">
                  {coordsText} — {label}
                </p>
              </div>
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={() =>
                    setLayerMode((m) => (m === "street" ? "satellite" : "street"))
                  }
                  className="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container font-label text-label-sm"
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{layerMode === "street" ? "Satellite" : "Street"}</span>
                </button>
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 min-h-9 px-3 py-1.5 rounded border border-light-outline-variant bg-light-secondary text-light-on-secondary hover:opacity-90 font-label text-label-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Google Maps</span>
                </a>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  aria-label="Close expanded map"
                  className="w-9 h-9 rounded border border-light-outline-variant flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Search & GPS Bar (Interactive mode) */}
            {interactive ? (
              <div className="px-gutter-lg py-gutter-sm border-b border-light-outline-variant bg-light-surface flex flex-col gap-gutter-xs">
                <form
                  onSubmit={(e) => void handleSearch(e)}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-gutter-sm"
                >
                  <div className="relative flex-1 min-w-[200px]">
                    <Search
                      className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search street, sector, landmark, or city..."
                      className="w-full min-h-10 pl-9 pr-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={searching}
                    className="inline-flex items-center justify-center gap-1.5 min-h-10 px-4 py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm disabled:opacity-60"
                  >
                    {searching ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>Search</span>
                  </button>
                  {onLocateClick ? (
                    <button
                      type="button"
                      onClick={onLocateClick}
                      disabled={locating}
                      className="inline-flex items-center justify-center gap-1.5 min-h-10 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm disabled:opacity-60"
                    >
                      {locating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>GPS</span>
                    </button>
                  ) : null}
                </form>

                {searchError ? (
                  <p className="font-body text-body-sm text-light-error">{searchError}</p>
                ) : null}

                {searchResults.length > 0 ? (
                  <ul className="max-h-40 overflow-y-auto divide-y divide-light-outline-variant border border-light-outline-variant rounded bg-light-surface-container-lowest">
                    {searchResults.map((item) => (
                      <li key={item.place_id}>
                        <button
                          type="button"
                          onClick={() => handlePickResult(item)}
                          className="w-full text-left px-3 py-2 font-body text-body-sm text-light-on-surface hover:bg-light-surface-container-low flex items-center gap-2"
                        >
                          <MapPin className="w-3.5 h-3.5 text-light-error shrink-0" aria-hidden="true" />
                          <span className="truncate">{item.display_name}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {/* Large Interactive Map Area */}
            <div className="relative flex-1 min-h-[380px] h-[64vh] w-full">
              <DynamicLeafletMap
                lat={lat}
                lng={lng}
                zoom={17}
                layerMode={layerMode}
                interactive={interactive}
                onPinChange={interactive ? (a, b) => void handlePinChange(a, b) : undefined}
                className="w-full h-full"
              />
            </div>

            {/* Modal Footer */}
            <div className="px-gutter-lg py-gutter-sm border-t border-light-outline-variant bg-light-surface-container-lowest flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                {resolvingAddress
                  ? "Resolving street address..."
                  : interactive
                    ? "Click anywhere on the map or drag the red pin to exact pole location."
                    : label}
              </span>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="min-h-9 px-4 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm shrink-0"
              >
                {interactive ? "Confirm location" : "Close"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
