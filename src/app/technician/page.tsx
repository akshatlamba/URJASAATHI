"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, MapPin, ShieldAlert } from "lucide-react";
import { PriorityBadge } from "@/components/PriorityBadge";
import { CardSkeleton } from "@/components/StateViews";
import { TechnicianShell } from "@/components/TechnicianShell";
import { listComplaints } from "@/lib/api";
import { useSession } from "@/lib/session-store";
import type { Complaint } from "@/lib/types";

export default function TechnicianTasksPage() {
  const user = useSession((s) => s.user);
  const [tasks, setTasks] = useState<Complaint[]>([]);
  const [filter, setFilter] = useState<"ACTIVE" | "RESOLVED">("ACTIVE");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listComplaints()
      .then(setTasks)
      .finally(() => setLoading(false));
  }, []);

  const activeTasks = tasks.filter((t) => t.status !== "RESOLVED");
  const resolvedTasks = tasks.filter((t) => t.status === "RESOLVED");
  const shown = filter === "ACTIVE" ? activeTasks : resolvedTasks;
  const urgentCount = activeTasks.filter((t) => t.safety_flag).length;

  return (
    <TechnicianShell>
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Crew Header Card */}
        <section className="urjasathi-hero-banner rounded-md bg-primary text-on-primary p-gutter-lg flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider opacity-85">
                {user?.office ?? "Sector 14 Field Crew"}
              </span>
              <h1 className="font-headline text-headline-lg font-bold mt-0.5">
                {user?.name ?? "Rajesh Kumar"}
              </h1>
            </div>
            {urgentCount > 0 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-error text-on-error font-mono text-[11px] font-semibold">
                <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                {urgentCount} urgent
              </span>
            ) : null}
          </div>
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-on-primary/20 font-mono text-[11px]">
            <div>
              <span className="block opacity-80">Assigned</span>
              <span className="text-title-md font-bold tabular-nums">{activeTasks.length}</span>
            </div>
            <div>
              <span className="block opacity-80">Safety</span>
              <span className="text-title-md font-bold tabular-nums">{urgentCount}</span>
            </div>
            <div>
              <span className="block opacity-80">Completed</span>
              <span className="text-title-md font-bold tabular-nums">{resolvedTasks.length}</span>
            </div>
          </div>
        </section>

        {/* Active / Completed Toggle */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded bg-surface-container border border-outline-variant">
          <button
            type="button"
            onClick={() => setFilter("ACTIVE")}
            className={`min-h-9 rounded-sm font-label text-label-sm ${
              filter === "ACTIVE"
                ? "bg-surface-card text-secondary font-semibold border border-outline-variant"
                : "text-on-surface-variant"
            }`}
          >
            Active ({activeTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("RESOLVED")}
            className={`min-h-9 rounded-sm font-label text-label-sm ${
              filter === "RESOLVED"
                ? "bg-surface-card text-secondary font-semibold border border-outline-variant"
                : "text-on-surface-variant"
            }`}
          >
            Completed ({resolvedTasks.length})
          </button>
        </div>

        {/* Task Cards */}
        {loading ? (
          <CardSkeleton lines={4} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
            {shown.map((task) => (
              <Link
                key={task.id}
                href={`/technician/tasks/${encodeURIComponent(task.id)}`}
                className={`rounded-md border p-gutter-md flex flex-col gap-2 bg-surface-card transition-colors hover:border-secondary ${
                  task.safety_flag && task.status !== "RESOLVED"
                    ? "border-error"
                    : "border-outline-variant"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-label-sm font-semibold text-secondary tabular-nums">
                    {task.id}
                  </span>
                  {task.status === "RESOLVED" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-mono text-[10px] uppercase">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" /> Resolved
                    </span>
                  ) : (
                    <PriorityBadge priority={task.priority} size="sm" />
                  )}
                </div>

                <h2 className="font-title text-label-lg text-on-surface line-clamp-2">
                  {task.text}
                </h2>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant text-[12px] text-on-surface-variant">
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="w-3.5 h-3.5 text-error shrink-0" aria-hidden="true" />
                    <span className="truncate">{task.location?.label ?? task.recommended_office}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-label font-semibold text-secondary shrink-0">
                    Open <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </TechnicianShell>
  );
}
