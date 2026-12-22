"use client";

import { useState } from "react";
import { LogOut, Mail, ShieldCheck, Wrench } from "lucide-react";
import { SignOutConfirmModal } from "@/components/SignOutConfirm";
import { TechnicianShell } from "@/components/TechnicianShell";
import { useSession } from "@/lib/session-store";

export default function TechnicianProfilePage() {
  const user = useSession((s) => s.user);
  const [signOutOpen, setSignOutOpen] = useState(false);

  return (
    <TechnicianShell title="Technician Profile">
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-lg max-w-4xl w-full mx-auto flex flex-col gap-gutter-lg">
        <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-secondary text-on-secondary font-headline text-headline-md font-bold flex items-center justify-center shrink-0">
            RK
          </div>
          <div className="min-w-0">
            <h1 className="font-headline text-headline-md text-on-surface truncate">
              {user?.name ?? "Rajesh Kumar"}
            </h1>
            <p className="font-mono text-label-sm text-on-surface-variant">
              {user?.office ?? "Sector 14 Field Crew"}
            </p>
            <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-success-container text-on-success-container font-mono text-[10px] uppercase">
              <ShieldCheck className="w-3 h-3" aria-hidden="true" /> Certified HT Lineman
            </span>
          </div>
        </section>

        <section className="rounded-md border border-outline-variant bg-surface-card divide-y divide-outline-variant">
          <div className="p-gutter-md flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-variant">
              <Wrench className="w-4 h-4" aria-hidden="true" /> Crew Unit
            </span>
            <span className="font-mono text-label-sm text-on-surface">Line Unit A (11 kV)</span>
          </div>
          <div className="p-gutter-md flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-label text-label-sm text-on-surface-variant">
              <Mail className="w-4 h-4" aria-hidden="true" /> Email
            </span>
            <span className="font-mono text-label-sm text-on-surface truncate">
              {user?.email ?? "technician@demo.urjasathi.in"}
            </span>
          </div>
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
    </TechnicianShell>
  );
}
