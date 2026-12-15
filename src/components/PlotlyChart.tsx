"use client";

import dynamic from "next/dynamic";
import type { Config, Data, Layout } from "plotly.js";
import { useEffect, useState } from "react";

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

export function useResolvedChartTokens(): ThemeTokens {
  const [tokens, setTokens] = useState<ThemeTokens>({
    inkNavy: "rgb(15, 30, 46)",
    electricAmber: "rgb(242, 169, 0)",
    safetyRed: "rgb(200, 55, 45)",
    normalGreen: "rgb(47, 125, 91)",
    outline: "rgb(139, 134, 124)",
    hairline: "rgb(218, 214, 204)",
    surface: "rgb(255, 255, 255)",
    mutedInk: "rgb(74, 85, 98)",
    track: "rgb(240, 236, 225)",
  });

  useEffect(() => {
    const styles = getComputedStyle(document.documentElement);
    const readRgb = (varName: string, fallback: string) => {
      const v = styles.getPropertyValue(varName).trim();
      return v ? `rgb(${v.split(/\s+/).join(", ")})` : fallback;
    };

    setTokens({
      inkNavy: readRgb("--color-ink-navy", "rgb(15, 30, 46)"),
      electricAmber: readRgb("--color-electric-amber", "rgb(242, 169, 0)"),
      safetyRed: readRgb("--color-safety-red", "rgb(200, 55, 45)"),
      normalGreen: readRgb("--color-normal-green", "rgb(47, 125, 91)"),
      outline: readRgb("--color-light-outline", "rgb(139, 134, 124)"),
      hairline: readRgb("--color-hairline-border", "rgb(218, 214, 204)"),
      surface: readRgb("--color-pure-white", "rgb(255, 255, 255)"),
      mutedInk: readRgb("--color-light-on-surface-variant", "rgb(74, 85, 98)"),
      track: readRgb("--color-chart-track", "rgb(240, 236, 225)"),
    });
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

  const mergedLayout: Partial<Layout> = {
    autosize: true,
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: {
      family: "IBM Plex Sans, sans-serif",
      size: 12,
      color: tokens.inkNavy,
    },
    margin: { l: 36, r: 16, t: 16, b: 32 },
    ...layout,
  };

  const mergedConfig: Partial<Config> = {
    displayModeBar: false,
    responsive: true,
    ...config,
  };

  return (
    <div className={className} role="img" aria-label={ariaLabel}>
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
