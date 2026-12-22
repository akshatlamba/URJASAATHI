"use client";

import { useState } from "react";
import { LogOut, Mail, Phone, ShieldCheck, Zap } from "lucide-react";
import { ConsumerShell } from "@/components/ConsumerShell";
import { SignOutConfirmModal } from "@/components/SignOutConfirm";
import { useSession } from "@/lib/session-store";

export default function ConsumerProfilePage() {
  const user = useSession((s) => s.user);
  const [smsAlerts, setSmsAlerts] = useState(true);
  const [outageAlerts, setOutageAlerts] = useState(true);
  const [signOutOpen, setSignOutOpen] = useState(false);

  const initials = (user?.name ?? "Ravi Kumar")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <ConsumerShell title="Profile">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg max-w-3xl w-full mx-auto flex flex-col gap-gutter-lg">
        <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-primary text-on-primary font-headline text-headline-md font-bold flex items-center justify-center shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {user?.name ?? "Ravi Kumar"}
            </h1>
            <p className="font-mono text-label-sm text-on-surface-variant tabular-nums">
              {user?.consumer_account ?? "4821 7730 15"}
            </p>
            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-mono text-[10px] uppercase">
              <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Verified Consumer
            </span>
          </div>
        </section>

        <section className="rounded-md border border-outline-variant bg-surface-card divide-y divide-outline-variant">
          <div className="p-gutter-md flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-variant">
              <Zap className="w-4 h-4" aria-hidden="true" /> Feeder &amp; Sub-Division
            </span>
            <span className="font-mono text-label-sm text-on-surface">11 kV Rai Feeder</span>
          </div>
          <div className="p-gutter-md flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-variant">
              <Mail className="w-4 h-4" aria-hidden="true" /> Email
            </span>
            <span className="font-mono text-label-sm text-on-surface truncate">
              {user?.email ?? "consumer@demo.urjasathi.in"}
            </span>
          </div>
          <div className="p-gutter-md flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-variant">
              <Phone className="w-4 h-4" aria-hidden="true" /> Mobile
            </span>
            <span className="font-mono text-label-sm text-on-surface tabular-nums">
              +91 98204 51920
            </span>
          </div>
        </section>

        <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-md flex flex-col gap-3">
          <h2 className="font-label text-label-sm uppercase tracking-wider text-on-surface-variant">
            Notification Preferences
          </h2>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">SMS status updates</span>
            <input
              type="checkbox"
              checked={smsAlerts}
              onChange={(e) => setSmsAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
            />
          </label>
          <label className="flex items-center justify-between gap-2 cursor-pointer">
            <span className="font-body text-body-md text-on-surface">Planned outage alerts</span>
            <input
              type="checkbox"
              checked={outageAlerts}
              onChange={(e) => setOutageAlerts(e.target.checked)}
              className="w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
            />
          </label>
        </section>

        <button
          type="button"
          onClick={() => setSignOutOpen(true)}
          className="w-full min-h-11 rounded border border-error bg-error-container text-on-error-container font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2"
        >
          <LogOut className="w-4 h-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </main>

      <SignOutConfirmModal open={signOutOpen} onClose={() => setSignOutOpen(false)} />
    </ConsumerShell>
  );
}
