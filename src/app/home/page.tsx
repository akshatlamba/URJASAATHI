"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  FilePlus2,
  Map,
  MapPin,
  PhoneCall,
  ShieldCheck,
} from "lucide-react";
import { ConsumerShell } from "@/components/ConsumerShell";
import { PriorityBadge } from "@/components/PriorityBadge";
import { CardSkeleton } from "@/components/StateViews";
import { listComplaints, listInterruptions, listNotifications } from "@/lib/api";
import { useSession } from "@/lib/session-store";
import { formatIstTimestamp } from "@/lib/sorting";
import type {
  Complaint,
  PlannedInterruption,
  ServiceNotification,
} from "@/lib/types";

export default function ConsumerHomePage() {
  const user = useSession((s) => s.user);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [interruptions, setInterruptions] = useState<PlannedInterruption[]>([]);
  const [notifications, setNotifications] = useState<ServiceNotification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([listComplaints(), listInterruptions(), listNotifications()])
      .then(([c, i, n]) => {
        if (!active) return;
        setComplaints(c);
        setInterruptions(i);
        setNotifications(n);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const accountNo = user?.consumer_account ?? "4821 7730 15";
  const recent = complaints.slice(0, 4);
  const upcoming = interruptions.filter((i) => i.status !== "COMPLETED").slice(0, 3);
  const urgentAlert = notifications.find((n) => n.severity === "URGENT");

  return (
    <ConsumerShell>
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-lg">
        {/* Account Hero Banner */}
        <section className="urjasathi-hero-banner rounded-md bg-primary text-on-primary p-gutter-lg lg:p-gutter-xl flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-[11px] uppercase tracking-wider opacity-85">
              Welcome back
            </span>
            <h1 className="font-headline text-headline-lg lg:text-display-lg-mobile font-bold">
              {user?.name ?? "Ravi Kumar"}
            </h1>
            <p className="font-mono text-label-sm opacity-90 tabular-nums">
              Consumer No. {accountNo} • Sector 14 Sub-Division (11 kV Rai Feeder)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-on-primary/15 font-mono text-[11px] uppercase">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              Supply Active
            </span>
            <Link
              href="/file-complaint"
              className="urjasathi-hero-cta hidden md:inline-flex items-center gap-1.5 min-h-9 px-4 rounded-full bg-surface-card text-primary font-label text-label-sm font-semibold hover:opacity-95"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              File New Complaint
            </Link>
          </div>
        </section>

        {/* Urgent Service Alert Banner */}
        {urgentAlert ? (
          <Link
            href="/notifications"
            className="rounded-md border border-error bg-error-container p-gutter-md flex items-start gap-3 text-on-error-container hover:opacity-95"
          >
            <AlertTriangle className="w-5 h-5 text-error shrink-0 mt-0.5" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-label text-label-sm font-semibold">{urgentAlert.title}</p>
              <p className="font-body text-body-sm mt-0.5">{urgentAlert.message}</p>
            </div>
            <ArrowRight className="w-4 h-4 shrink-0 mt-1 hidden sm:block" aria-hidden="true" />
          </Link>
        ) : null}

        {/* Responsive 2-Column Laptop Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Primary Column */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Quick Actions: 2-col mobile, 4-col tablet/laptop */}
            <section className="flex flex-col gap-gutter-sm">
              <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                Quick Actions
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-gutter-sm">
                <Link
                  href="/file-complaint"
                  className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2 hover:border-primary transition-colors"
                >
                  <span className="w-9 h-9 rounded bg-primary-container text-on-primary-container flex items-center justify-center">
                    <FilePlus2 className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-title text-label-lg text-on-surface">File Complaint</span>
                  <span className="font-body text-[12px] text-on-surface-variant">Photo, map &amp; voice</span>
                </Link>

                <Link
                  href={recent[0] ? `/track/${recent[0].id}` : "/my-complaints"}
                  className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2 hover:border-primary transition-colors"
                >
                  <span className="w-9 h-9 rounded bg-secondary-container text-on-secondary-container flex items-center justify-center">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-title text-label-lg text-on-surface">Track Status</span>
                  <span className="font-body text-[12px] text-on-surface-variant">Live ETA &amp; timeline</span>
                </Link>

                <Link
                  href="/outage-map"
                  className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2 hover:border-primary transition-colors"
                >
                  <span className="w-9 h-9 rounded bg-warning-container text-on-warning-container flex items-center justify-center">
                    <Map className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-title text-label-lg text-on-surface">Outage Map</span>
                  <span className="font-body text-[12px] text-on-surface-variant">Street &amp; satellite</span>
                </Link>

                <Link
                  href="/interruptions"
                  className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2 hover:border-primary transition-colors"
                >
                  <span className="w-9 h-9 rounded bg-surface-container text-on-surface flex items-center justify-center">
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="font-title text-label-lg text-on-surface">Planned Cuts</span>
                  <span className="font-body text-[12px] text-on-surface-variant">Schedule &amp; alerts</span>
                </Link>
              </div>
            </section>

            {/* Recent Complaints */}
            <section className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Recent Complaints
                </h2>
                <Link href="/my-complaints" className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline">
                  View all <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
              {loading ? (
                <CardSkeleton lines={3} />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-2.5">
                  {recent.map((c) => (
                    <Link
                      key={c.id}
                      href={`/track/${encodeURIComponent(c.id)}`}
                      className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-2 hover:border-primary transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-label-sm text-primary font-semibold tabular-nums">
                          {c.id}
                        </span>
                        <PriorityBadge priority={c.priority} size="sm" />
                      </div>
                      <p className="font-body text-body-md text-on-surface line-clamp-2">
                        {c.text}
                      </p>
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-on-surface-variant">
                        <span className="truncate">{c.recommended_office}</span>
                        <span className="tabular-nums shrink-0">{formatIstTimestamp(c.submitted_at)}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Rail Column */}
          <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <section className="flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
                  Planned Interruptions
                </h2>
                <Link href="/interruptions" className="inline-flex items-center gap-1 font-label text-label-sm text-primary hover:underline">
                  Calendar <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="flex flex-col gap-2.5">
                {upcoming.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex items-start gap-3"
                  >
                    <span className="w-9 h-9 rounded bg-info-container text-on-info-container flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-label text-label-lg text-on-surface">{item.title}</p>
                      <p className="font-mono text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
                        {item.date} · {item.time_window}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant mt-1">
                        {item.area} · {item.feeder}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Emergency Helpline Card */}
            <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex items-start gap-3">
              <span className="w-10 h-10 rounded-full bg-error-container text-error flex items-center justify-center shrink-0">
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h3 className="font-title text-label-lg text-on-surface">
                  Immediate Electrical Hazard?
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant mt-1">
                  If someone is near a sparking pole, fallen live wire, or transformer fire, call{" "}
                  <strong className="font-mono text-error">112</strong> or your sub-division emergency line immediately.
                </p>
              </div>
            </section>
          </aside>
        </div>
      </main>
    </ConsumerShell>
  );
}
