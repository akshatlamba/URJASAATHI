"use client";

import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { CardSkeleton } from "@/components/StateViews";
import { listInterruptions } from "@/lib/api";
import type { PlannedInterruption } from "@/lib/types";

export default function OperatorInterruptionCalendarPage() {
  const [items, setItems] = useState<PlannedInterruption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listInterruptions()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell title="Planned Interruption Calendar">
      {loading ? (
        <CardSkeleton lines={5} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {items.map((item) => {
            const done = item.status === "COMPLETED";
            return (
              <article
                key={item.id}
                className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] text-primary font-semibold">
                      {item.id} • {item.feeder}
                    </span>
                    <h2 className="font-headline text-title-md text-on-surface mt-0.5">
                      {item.title}
                    </h2>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] uppercase shrink-0 ${
                      done
                        ? "bg-success-container text-on-success-container"
                        : "bg-info-container text-on-info-container"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Clock className="w-3 h-3" aria-hidden="true" />
                    )}
                    {item.status}
                  </span>
                </div>
                <p className="font-body text-body-md text-on-surface-variant">
                  {item.reason}
                </p>
                <div className="pt-3 border-t border-outline-variant flex flex-wrap items-center justify-between gap-2 font-mono text-label-sm text-on-surface-variant tabular-nums">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.date} · {item.time_window}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.affected_consumers} affected
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
