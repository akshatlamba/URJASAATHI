"use client";

import { useId } from "react";

interface UrjasathiLogoProps {
  /** Pixel size for width & height (square emblem) */
  size?: number;
  /** "dark" for dark midnight surfaces, "light" for white/paper surfaces, "auto" switches via .dark class */
  variant?: "dark" | "light" | "auto";
  className?: string;
}

function EmblemSvg({
  size,
  mode,
  uid,
  className,
}: {
  size: number;
  mode: "dark" | "light";
  uid: string;
  className: string;
}) {
  const arcGradId = `urja-arc-${mode}-${uid}`;
  const boltGradId = `urja-bolt-${mode}-${uid}`;
  const isDark = mode === "dark";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={arcGradId}
          x1={isDark ? "22" : "64"}
          y1={isDark ? "98" : "108"}
          x2={isDark ? "96" : "64"}
          y2={isDark ? "20" : "16"}
          gradientUnits="userSpaceOnUse"
        >
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#4A92EC" />
              <stop offset="45%" stopColor="#7AB8F5" />
              <stop offset="100%" stopColor="#FFD166" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#072B5E" />
              <stop offset="40%" stopColor="#005FAF" />
              <stop offset="72%" stopColor="#E08A1E" />
              <stop offset="100%" stopColor="#F59E0B" />
            </>
          )}
        </linearGradient>
        <linearGradient
          id={boltGradId}
          x1="106"
          y1="36"
          x2="78"
          y2="94"
          gradientUnits="userSpaceOnUse"
        >
          {isDark ? (
            <>
              <stop offset="0%" stopColor="#FFE08A" />
              <stop offset="100%" stopColor="#F59E0B" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="48%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#005FAF" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Sweeping broken circular energy arc */}
      <path
        d="M 90.5 96.5 A 45 45 0 1 1 99.5 41.2 L 104.2 38.6 A 50 50 0 1 0 93.8 99.8 Z"
        fill={`url(#${arcGradId})`}
      />
      <path
        d="M 22.8 56.5 A 43 43 0 0 1 56.5 22.2 A 46 46 0 0 0 25.4 58.2 Z"
        fill={isDark ? "#FFD166" : "#F59E0B"}
        opacity={isDark ? 0.85 : 0.9}
      />

      {/* Symmetrical electricity transmission pylon (exact Stitch geometry) */}
      <g
        stroke={isDark ? "#F0F6FF" : "#072B5E"}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Tapered main legs */}
        <line x1="64" y1="21" x2="48" y2="100" />
        <line x1="64" y1="21" x2="80" y2="100" />

        {/* Upper cross-arm + diagonal struts + insulator drops */}
        <line x1="40" y1="44" x2="88" y2="44" />
        <line x1="60.5" y1="35" x2="40" y2="44" />
        <line x1="67.5" y1="35" x2="88" y2="44" />
        <line x1="40" y1="44" x2="40" y2="49" />
        <line x1="88" y1="44" x2="88" y2="49" />

        {/* Lower cross-arm + diagonal struts + insulator drops */}
        <line x1="34" y1="63" x2="94" y2="63" />
        <line x1="57" y1="53" x2="34" y2="63" />
        <line x1="71" y1="53" x2="94" y2="63" />
        <line x1="34" y1="63" x2="34" y2="68" />
        <line x1="94" y1="63" x2="94" y2="68" />

        {/* Horizontal lattice bar */}
        <line x1="52.4" y1="78" x2="75.6" y2="78" />

        {/* Diagonal X-bracing */}
        <line x1="59.3" y1="44" x2="72.5" y2="63" />
        <line x1="68.7" y1="44" x2="55.5" y2="63" />
        <line x1="55.5" y1="63" x2="75.6" y2="78" />
        <line x1="72.5" y1="63" x2="52.4" y2="78" />
        <line x1="52.4" y1="78" x2="78.8" y2="95" />
        <line x1="75.6" y1="78" x2="49.2" y2="95" />
      </g>

      {/* Diagonal lightning bolt intersecting upper-right arc gap */}
      <polygon
        points="106,36 86,64 95,64 77,94 103,60 93,60"
        fill={`url(#${boltGradId})`}
      />
    </svg>
  );
}

/**
 * URJASATHI Brand Emblem (Stitch pure vector SVG, transparent background).
 * Renders cleanly from 16px favicon up to 64px+ header sizes.
 */
export function UrjasathiLogo({
  size = 38,
  variant = "auto",
  className = "",
}: UrjasathiLogoProps) {
  const uid = useId().replace(/:/g, "");

  if (variant === "dark" || variant === "light") {
    return <EmblemSvg size={size} mode={variant} uid={uid} className={className} />;
  }

  return (
    <span className="inline-flex items-center justify-center shrink-0">
      <EmblemSvg size={size} mode="dark" uid={uid} className={`hidden dark:block ${className}`} />
      <EmblemSvg size={size} mode="light" uid={uid} className={`block dark:hidden ${className}`} />
    </span>
  );
}
