"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Calendar, CheckCircle2, Clock, Map, Users } from "lucide-react";
import { ConsumerShell } from "@/components/ConsumerShell";
import { CardSkeleton } from "@/components/StateViews";
import { listInterruptions } from "@/lib/api";
import type { PlannedInterruption } from "@/lib/types";

export default function ConsumerInterruptionsPage() {
  const [items, setItems] = useState<PlannedInterruption[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listInterruptions()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <ConsumerShell title="Interruption Calendar">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">December 2026</h1>
            <p className="font-body text-body-sm text-on-surface-variant">
              Scheduled maintenance &amp; feeder shutdown windows
            </p>
          </div>
          <Link
            href="/outage-map"
            className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded bg-primary text-on-primary font-label text-label-sm shrink-0"
          >
            <Map className="w-3.5 h-3.5" aria-hidden="true" />
            Live Map
          </Link>
        </div>

        {loading ? (
          <CardSkeleton lines={4} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {items.map((item) => {
              const done = item.status === "COMPLETED";
              return (
                <article
                  key={item.id}
                  className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
                        {item.id} · {item.feeder}
                      </span>
                      <h2 className="font-title text-title-md text-on-surface mt-0.5">
                        {item.title}
                      </h2>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] uppercase shrink-0 ${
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
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {item.reason}
                  </p>
                  <div className="pt-2 border-t border-outline-variant flex flex-wrap items-center gap-3 font-mono text-[11px] text-on-surface-variant tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      {item.date} ({item.time_window})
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
      </main>
    </ConsumerShell>
  );
}
