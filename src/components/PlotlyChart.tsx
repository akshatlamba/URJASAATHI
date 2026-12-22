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
    inkNavy: "rgb(25, 28, 34)",
    electricAmber: "rgb(0, 95, 175)",
    safetyRed: "rgb(186, 26, 26)",
    normalGreen: "rgb(0, 109, 48)",
    outline: "rgb(116, 119, 126)",
    hairline: "rgb(196, 198, 206)",
    surface: "rgb(255, 255, 255)",
    mutedInk: "rgb(68, 71, 78)",
    track: "rgb(239, 240, 249)",
  });

  useEffect(() => {
    const read = () => {
      const target =
        document.querySelector(".dark") ?? document.documentElement;
      const styles = getComputedStyle(target);
      const readRgb = (varName: string, fallback: string) => {
        const v = styles.getPropertyValue(varName).trim();
        return v ? `rgb(${v.split(/\s+/).join(", ")})` : fallback;
      };

      setTokens({
        inkNavy: readRgb("--color-ink-navy", "rgb(25, 28, 34)"),
        electricAmber: readRgb("--color-electric-amber", "rgb(0, 95, 175)"),
        safetyRed: readRgb("--color-safety-red", "rgb(186, 26, 26)"),
        normalGreen: readRgb("--color-normal-green", "rgb(0, 109, 48)"),
        outline: readRgb("--color-outline", "rgb(116, 119, 126)"),
        hairline: readRgb("--color-hairline-border", "rgb(196, 198, 206)"),
        surface: readRgb("--color-surface-card", "rgb(255, 255, 255)"),
        mutedInk: readRgb("--color-on-surface-variant", "rgb(68, 71, 78)"),
        track: readRgb("--color-chart-track", "rgb(239, 240, 249)"),
      });
    };

    read();
    const observer = new MutationObserver(read);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
      subtree: true,
    });
    return () => observer.disconnect();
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
      family: "Inter, sans-serif",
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
