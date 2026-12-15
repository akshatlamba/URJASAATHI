"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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

  return (
    <AppShell
      title="MODEL GOVERNANCE & AUDIT"
      headerRight={
        <div className="flex flex-wrap items-center gap-gutter-md font-mono text-label-sm text-light-on-surface-variant tabular-nums">
          <span>Model: v2.4</span>
          <span>Dataset: ds-2026-12-demo</span>
          <span>Last trained: 10 Dec 2026</span>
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
