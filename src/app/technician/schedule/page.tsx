"use client";

import { useEffect, useState } from "react";
import { Calendar, Clock } from "lucide-react";
import { CardSkeleton } from "@/components/StateViews";
import { TechnicianShell } from "@/components/TechnicianShell";
import { listInterruptions } from "@/lib/api";
import type { PlannedInterruption } from "@/lib/types";

export default function TechnicianSchedulePage() {
  const [items, setItems] = useState<PlannedInterruption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listInterruptions()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <TechnicianShell title="Shift Schedule">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Maintenance Schedule
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Assigned feeder shutdowns &amp; preventive inspection windows
          </p>
        </div>

        {loading ? (
          <CardSkeleton lines={4} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-sm">
            {items.map((item) => (
              <article
                key={item.id}
                className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-secondary font-semibold">
                    {item.feeder}
                  </span>
                  <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                    {item.status}
                  </span>
                </div>
                <h2 className="font-title text-label-lg text-on-surface">{item.title}</h2>
                <p className="font-mono text-[11px] text-on-surface-variant inline-flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {item.date}
                  <Clock className="w-3.5 h-3.5 ml-2" aria-hidden="true" />
                  {item.time_window}
                </p>
              </article>
            ))}
          </div>
        )}
      </main>
    </TechnicianShell>
  );
}
