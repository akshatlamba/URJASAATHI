"use client";

import dynamic from "next/dynamic";
import type { Config, Data, Layout } from "plotly.js";
import { useEffect, useMemo, useState } from "react";

const Plot = dynamic(() => import("react-plotly.js"), {
  ssr: false,
  loading: () => (
    <div
      className="w-full h-48 rounded bg-light-surface-container-low animate-pulse"
      aria-busy="true"
      aria-label="Loading chart"
    />
  ),
});

export interface ThemeTokens {
  inkNavy: string;
  electricAmber: string;
  safetyRed: string;
  normalGreen: string;
  outline: string;
  hairline: string;
  surface: string;
  mutedInk: string;
  track: string;
}

const DEFAULT_TOKENS: ThemeTokens = {
  inkNavy: "rgb(25, 28, 34)",
  electricAmber: "rgb(0, 95, 175)",
  safetyRed: "rgb(186, 26, 26)",
  normalGreen: "rgb(0, 109, 48)",
  outline: "rgb(116, 119, 126)",
  hairline: "rgb(196, 198, 206)",
  surface: "rgb(255, 255, 255)",
  mutedInk: "rgb(68, 71, 78)",
  track: "rgb(239, 240, 249)",
};

function readCurrentTokens(): ThemeTokens {
  const target = document.querySelector(".dark") ?? document.documentElement;
  const styles = getComputedStyle(target);
  const readRgb = (varName: string, fallback: string) => {
    const v = styles.getPropertyValue(varName).trim();
    return v ? `rgb(${v.split(/\s+/).join(", ")})` : fallback;
  };
  return {
    inkNavy: readRgb("--color-ink-navy", DEFAULT_TOKENS.inkNavy),
    electricAmber: readRgb("--color-electric-amber", DEFAULT_TOKENS.electricAmber),
    safetyRed: readRgb("--color-safety-red", DEFAULT_TOKENS.safetyRed),
    normalGreen: readRgb("--color-normal-green", DEFAULT_TOKENS.normalGreen),
    outline: readRgb("--color-outline", DEFAULT_TOKENS.outline),
    hairline: readRgb("--color-hairline-border", DEFAULT_TOKENS.hairline),
    surface: readRgb("--color-surface-card", DEFAULT_TOKENS.surface),
    mutedInk: readRgb("--color-on-surface-variant", DEFAULT_TOKENS.mutedInk),
    track: readRgb("--color-chart-track", DEFAULT_TOKENS.track),
  };
}

function tokensEqual(a: ThemeTokens, b: ThemeTokens): boolean {
  return (
    a.inkNavy === b.inkNavy &&
    a.electricAmber === b.electricAmber &&
    a.safetyRed === b.safetyRed &&
    a.normalGreen === b.normalGreen &&
    a.outline === b.outline &&
    a.hairline === b.hairline &&
    a.surface === b.surface &&
    a.mutedInk === b.mutedInk &&
    a.track === b.track
  );
}

export function useResolvedChartTokens(): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>(DEFAULT_TOKENS);

  useEffect(() => {
    const updateIfChanged = () => {
      const next = readCurrentTokens();
      setTokens((prev) => (tokensEqual(prev, next) ? prev : next));
    };

    updateIfChanged();

    // Watch ONLY explicit theme toggle events & the root theme container class (never subtree: true!)
    const onThemeChange = () => {
      requestAnimationFrame(updateIfChanged);
    };
    window.addEventListener("urjasathi-theme-change", onThemeChange);

    const observer = new MutationObserver(updateIfChanged);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    const themeShell = document.querySelector("[data-theme-shell]");
    if (themeShell) {
      observer.observe(themeShell, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }

    return () => {
      window.removeEventListener("urjasathi-theme-change", onThemeChange);
      observer.disconnect();
    };
  }, []);

  return tokens;
}

interface PlotlyChartProps {
  data: Data[];
  layout?: Partial<Layout>;
  config?: Partial<Config>;
  className?: string;
  ariaLabel?: string;
}

export function PlotlyChart({
  data,
  layout,
  config,
  className = "w-full h-56",
  ariaLabel,
}: PlotlyChartProps) {
  const tokens = useResolvedChartTokens();

  const mergedLayout = useMemo<Partial<Layout>>(
    () => ({
      autosize: true,
      paper_bgcolor: "rgba(0,0,0,0)",
      plot_bgcolor: "rgba(0,0,0,0)",
      font: {
        family: "Inter, sans-serif",
        size: 12,
        color: tokens.inkNavy,
      },
      margin: { l: 36, r: 16, t: 16, b: 32 },
      ...layout,
    }),
    [layout, tokens.inkNavy]
  );

  const mergedConfig = useMemo<Partial<Config>>(
    () => ({
      displayModeBar: false,
      responsive: true,
      ...config,
    }),
    [config]
  );

  return (
    <div className={`min-w-0 overflow-hidden ${className}`} role="img" aria-label={ariaLabel}>
      <Plot
        data={data}
        layout={mergedLayout}
        config={mergedConfig}
        useResizeHandler
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}
