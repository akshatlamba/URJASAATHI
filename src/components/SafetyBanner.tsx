import Link from "next/link";
import { AlertTriangle } from "lucide-react";

interface SafetyBannerProps {
  variant?: "strip" | "card" | "inline" | "consumer";
  title?: string;
  message: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
  pulse?: boolean;
  idsLabel?: string;
}

export function SafetyBanner({
  variant = "inline",
  title = "SAFETY PRIORITY:",
  message,
  actionLabel,
  actionHref,
  onAction,
  pulse = false,
  idsLabel,
}: SafetyBannerProps) {
  const pulseClass = pulse ? "animate-safety-pulse" : "";

  if (variant === "strip") {
    return (
      <div
        role="alert"
        className={`relative lg:sticky lg:top-0 z-40 bg-light-error text-light-on-error px-gutter-md lg:px-gutter-xl py-2 lg:py-gutter-sm border-b border-light-on-error-container ${pulseClass}`}
      >
        <div className="max-w-[1600px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-gutter-md">
          <div className="flex items-start sm:items-center gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0" strokeWidth={1.75} aria-hidden="true" />
            <p className="font-body text-body-sm leading-snug">
              <span className="font-label text-label-sm uppercase mr-1.5">{title}</span>
              <span>{message}</span>
            </p>
          </div>
          {actionLabel && actionHref ? (
            <Link
              href={actionHref}
              className="urjasathi-safety-cta self-start sm:self-auto inline-flex items-center gap-gutter-xs px-gutter-md py-1 rounded font-label text-label-sm uppercase hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <span>{actionLabel}</span>
            </Link>
          ) : null}
        </div>
      </div>
    );
  }

  if (variant === "card") {
    return (
      <div
        role="alert"
        className={`bg-light-error text-light-on-error rounded p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-lg ${pulseClass}`}
      >
        <div className="flex items-center gap-gutter-md">
          <AlertTriangle className="w-[22px] h-[22px] shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-label text-label-sm uppercase">{title}</span>
              {idsLabel ? (
                <span className="font-mono text-mono-md tabular-nums">{idsLabel}</span>
              ) : null}
            </div>
            <p className="font-body text-body-md mt-gutter-xs">{message}</p>
          </div>
        </div>
        {actionLabel ? (
          actionHref ? (
            <Link
              href={actionHref}
              className="urjasathi-safety-cta inline-flex items-center justify-center gap-gutter-sm min-h-9 px-gutter-md py-1.5 rounded hover:opacity-90 font-label text-label-sm uppercase whitespace-nowrap"
            >
              <span>{actionLabel}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="urjasathi-safety-cta inline-flex items-center justify-center gap-gutter-sm min-h-9 px-gutter-md py-1.5 rounded hover:opacity-90 font-label text-label-sm uppercase whitespace-nowrap"
            >
              <span>{actionLabel}</span>
            </button>
          )
        ) : null}
      </div>
    );
  }

  if (variant === "consumer") {
    return (
      <div
        role="alert"
        className={`bg-light-error-container/80 text-light-on-error-container border border-light-error/40 border-l-[3px] border-l-light-error rounded p-gutter-md flex items-center gap-gutter-md ${pulseClass}`}
      >
        <AlertTriangle className="w-5 h-5 shrink-0 text-light-error" strokeWidth={1.6} aria-hidden="true" />
        <p className="font-label text-label-sm text-pretty">{message}</p>
      </div>
    );
  }

  // Default "inline" banner (used in /complaints/[id])
  return (
    <div
      role="alert"
      className={`w-full bg-light-error text-light-on-error rounded p-gutter-lg flex items-center gap-gutter-md ${pulseClass}`}
    >
      <AlertTriangle className="w-[22px] h-[22px] shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <p className="font-label text-label-lg">
        {title} {message}
      </p>
    </div>
  );
}
