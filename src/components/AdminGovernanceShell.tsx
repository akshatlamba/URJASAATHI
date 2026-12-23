"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getModelMetrics } from "@/lib/api";
import { AppShell } from "./AppShell";

export function AdminGovernanceShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isModel = pathname === "/admin/model";
  const isAudit = pathname === "/admin/audit";
  const isUsers = pathname === "/admin/users";

  const [meta, setMeta] = useState({
    modelVersion: "v2.5-calibrated",
    datasetVersion: "—",
    lastTrained: "—",
  });

  useEffect(() => {
    let active = true;
    getModelMetrics()
      .then((m) => {
        if (!active) return;
        setMeta({
          modelVersion: m.model_version,
          datasetVersion: m.dataset_version,
          lastTrained: m.last_trained,
        });
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <AppShell
      title="MODEL GOVERNANCE & AUDIT"
      headerRight={
        <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1 font-mono text-[11px] sm:text-label-sm text-light-on-surface-variant tabular-nums">
          <span>Model: {meta.modelVersion}</span>
          <span>Dataset: {meta.datasetVersion}</span>
          <span>Last trained: {meta.lastTrained}</span>
        </div>
      }
      headerBottom={
        <div
          role="tablist"
          aria-label="Admin sections"
          className="flex items-center gap-gutter-sm overflow-x-auto"
        >
          <Link
            role="tab"
            aria-selected={isModel}
            href="/admin/model"
            className={`min-h-11 px-gutter-lg py-gutter-sm border-b-2 font-label text-label-lg transition-colors duration-state-change inline-flex items-center whitespace-nowrap ${
              isModel
                ? "border-light-primary text-light-on-surface"
                : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            Model Performance
          </Link>
          <Link
            role="tab"
            aria-selected={isAudit}
            href="/admin/audit"
            className={`min-h-11 px-gutter-lg py-gutter-sm border-b-2 font-label text-label-lg transition-colors duration-state-change inline-flex items-center whitespace-nowrap ${
              isAudit
                ? "border-light-primary text-light-on-surface"
                : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            Audit Log
          </Link>
          <Link
            role="tab"
            aria-selected={isUsers}
            href="/admin/users"
            className={`min-h-11 px-gutter-lg py-gutter-sm border-b-2 font-label text-label-lg transition-colors duration-state-change inline-flex items-center whitespace-nowrap ${
              isUsers
                ? "border-light-primary text-light-on-surface"
                : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
            }`}
          >
            Users
          </Link>
        </div>
      }
    >
      {children}
    </AppShell>
  );
}
