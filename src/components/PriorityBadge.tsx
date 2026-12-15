import { AlertTriangle, Check, Clock, CircleDot, Zap } from "lucide-react";
import type { Priority, Status } from "@/lib/types";

interface PriorityBadgeProps {
  priority: Priority;
  size?: "sm" | "md";
}

const PRIORITY_STYLES: Record<
  Priority,
  { classes: string; label: string; Icon: typeof AlertTriangle }
> = {
  URGENT: {
    classes: "bg-light-error text-light-on-error border border-light-error",
    label: "URGENT",
    Icon: AlertTriangle,
  },
  HIGH: {
    classes:
      "bg-light-warning-container text-light-on-warning-container border border-light-warning",
    label: "HIGH",
    Icon: Zap,
  },
  NORMAL: {
    classes:
      "bg-light-success-container text-light-on-success-container border border-light-success",
    label: "NORMAL",
    Icon: Check,
  },
};

export function PriorityBadge({ priority, size = "sm" }: PriorityBadgeProps) {
  const { classes, label, Icon } = PRIORITY_STYLES[priority];
  const padding = size === "md" ? "px-2.5 py-0.5" : "px-2 py-0.5";

  return (
    <span
      role="status"
      aria-label={`Priority: ${label}`}
      className={`inline-flex items-center gap-1 ${padding} rounded-full whitespace-nowrap ${classes}`}
    >
      <Icon className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="font-label text-label-sm uppercase">{label}</span>
    </span>
  );
}

interface StatusBadgeProps {
  status: Status;
}

const STATUS_STYLES: Record<
  Status,
  { classes: string; label: string; Icon: typeof CircleDot }
> = {
  OPEN: {
    classes:
      "bg-light-primary-container text-light-on-primary-container border border-light-primary",
    label: "OPEN",
    Icon: CircleDot,
  },
  IN_PROGRESS: {
    classes:
      "bg-light-surface-container-low text-light-on-surface border border-light-outline-variant",
    label: "IN PROGRESS",
    Icon: Clock,
  },
  RESOLVED: {
    classes:
      "bg-light-success-container text-light-on-success-container border border-light-success",
    label: "RESOLVED",
    Icon: Check,
  },
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const { classes, label, Icon } = STATUS_STYLES[status];

  return (
    <span
      role="status"
      aria-label={`Status: ${label}`}
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full whitespace-nowrap ${classes}`}
    >
      <Icon className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
      <span className="font-label text-label-sm uppercase">{label}</span>
    </span>
  );
}
