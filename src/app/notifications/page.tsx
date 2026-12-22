"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2 } from "lucide-react";
import { ConsumerShell } from "@/components/ConsumerShell";
import { CardSkeleton } from "@/components/StateViews";
import { listNotifications } from "@/lib/api";
import type { ServiceNotification } from "@/lib/types";

export default function ConsumerNotificationsPage() {
  const [items, setItems] = useState<ServiceNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listNotifications()
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <ConsumerShell title="Notifications">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg max-w-3xl flex flex-col gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-on-surface">
            Outage &amp; Service Alerts
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Real-time updates for your registered feeder and complaints
          </p>
        </div>

        {loading ? (
          <CardSkeleton lines={4} />
        ) : (
          <div className="flex flex-col gap-gutter-sm">
            {items.map((n) => {
              const Icon =
                n.severity === "URGENT"
                  ? AlertTriangle
                  : n.severity === "RESOLVED"
                    ? CheckCircle2
                    : Bell;
              const style =
                n.severity === "URGENT"
                  ? "bg-error-container border-error text-on-error-container"
                  : n.severity === "RESOLVED"
                    ? "bg-success-container border-success text-on-success-container"
                    : "bg-surface-card border-outline-variant text-on-surface";
              return (
                <article
                  key={n.id}
                  className={`rounded-md border p-gutter-md flex items-start gap-3 ${style}`}
                >
                  <Icon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-label text-label-lg font-semibold">{n.title}</h2>
                      <span className="font-mono text-[10px] opacity-80 shrink-0">
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="font-body text-body-sm mt-1 opacity-90">{n.message}</p>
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
