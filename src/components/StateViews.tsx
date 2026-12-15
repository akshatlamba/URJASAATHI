import { AlertCircle, RefreshCw } from "lucide-react";

export function KpiSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg"
      aria-busy="true"
      aria-label="Loading metrics"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col justify-between gap-gutter-md animate-pulse"
        >
          <div className="h-3 w-28 rounded bg-light-surface-container-low" />
          <div className="h-10 w-20 rounded bg-light-surface-container" />
          <div className="h-3 w-36 rounded bg-light-surface-container-low" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded overflow-hidden"
      aria-busy="true"
      aria-label="Loading complaint rows"
    >
      <div className="border-b border-light-outline-variant px-gutter-md py-gutter-md flex items-center justify-between">
        <div className="h-4 w-44 rounded bg-light-surface-container-low animate-pulse" />
        <div className="h-3 w-24 rounded bg-light-surface-container-low animate-pulse" />
      </div>
      <div className="divide-y divide-light-outline-variant">
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="px-gutter-md py-4 flex items-center justify-between gap-gutter-md animate-pulse"
          >
            <div className="h-4 w-20 rounded bg-light-surface-container" />
            <div className="flex-1 flex flex-col gap-1.5">
              <div className="h-4 w-3/4 rounded bg-light-surface-container-low" />
              <div className="h-3 w-1/3 rounded bg-light-surface-container-low" />
            </div>
            <div className="h-5 w-16 rounded-full bg-light-surface-container" />
            <div className="h-4 w-12 rounded bg-light-surface-container-low" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ lines = 4 }: { lines?: number }) {
  return (
    <div
      className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md animate-pulse"
      aria-busy="true"
      aria-label="Loading details"
    >
      <div className="h-4 w-40 rounded bg-light-surface-container" />
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-4 rounded bg-light-surface-container-low"
          style={{ width: `${90 - idx * 12}%` }}
        />
      ))}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col items-center justify-center text-center gap-gutter-md py-14">
      <svg
        width="48"
        height="48"
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-light-outline"
        aria-hidden="true"
      >
        <path d="M24 6L40 12V24C40 33.5 33 40.5 24 43C15 40.5 8 33.5 8 24V12L24 6Z" />
        <polyline points="17 24 22 29 31 19" className="text-light-success" />
      </svg>
      <div className="flex flex-col gap-1 max-w-md">
        <p className="font-title text-title-md text-light-on-surface">{title}</p>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          {description}
        </p>
      </div>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="min-h-10 px-gutter-md py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = "Unable to load grievance data",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="bg-light-error-container border border-light-error rounded p-gutter-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md"
    >
      <div className="flex items-start gap-gutter-md">
        <AlertCircle
          className="w-5 h-5 text-light-error shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="flex flex-col gap-1">
          <p className="font-title text-title-md text-light-on-error-container">
            {title}
          </p>
          <p className="font-body text-body-sm text-light-on-error-container">
            {message}
          </p>
        </div>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-1.5 rounded bg-light-surface-container-lowest border border-light-error text-light-error font-label text-label-sm hover:bg-light-surface"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Retry</span>
        </button>
      ) : null}
    </div>
  );
}
