"use client";

import Link from "next/link";
import { ArrowRight, Headphones, Shield, UserCheck, Wrench, Zap } from "lucide-react";

const ROLE_CARDS = [
  {
    id: "consumer",
    href: "/login/consumer",
    title: "Consumer Portal",
    subtitle: "File grievances, attach site photos, verify via OTP, and track outages live.",
    badge: "LIGHT MOBILE",
    Icon: UserCheck,
    accentClass: "bg-primary-container text-on-primary-container",
    borderHover: "hover:border-primary",
    ctaClass: "text-primary",
  },
  {
    id: "operator",
    href: "/login/operator",
    title: "Operator Portal",
    subtitle: "Dark command center with AI triage, safety escalation, SLA risk, and outage zones.",
    badge: "CONTROL ROOM",
    Icon: Headphones,
    accentClass: "bg-dark-charcoal text-on-primary",
    borderHover: "hover:border-primary",
    ctaClass: "text-primary",
  },
  {
    id: "technician",
    href: "/login/technician",
    title: "Field Technician Portal",
    subtitle: "View assigned jobs, navigate with Google/Leaflet maps, run checklists, and upload proof.",
    badge: "FIELD APP",
    Icon: Wrench,
    accentClass: "bg-secondary-container text-on-secondary-container",
    borderHover: "hover:border-secondary",
    ctaClass: "text-secondary",
  },
] as const;

export default function WelcomePage() {
  return (
    <div className="min-h-screen bg-surface bg-grid-paper text-on-surface flex flex-col">
      {/* Header */}
      <header className="border-b border-outline-variant bg-surface-card/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-gutter-lg h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center">
              <Zap className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            </span>
            <div>
              <span className="font-headline text-title-md font-bold tracking-tight block leading-none">
                URJASATHI
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-on-surface-variant">
                Unified Power Operations
              </span>
            </div>
          </div>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 min-h-9 px-4 rounded bg-primary text-on-primary font-label text-label-sm hover:opacity-90"
          >
            <span>Sign in</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Hero + Role Selection */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-gutter-lg py-12 lg:py-20 flex flex-col justify-center gap-12">
        <section className="max-w-2xl flex flex-col gap-4">
          <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-mono text-[11px] uppercase tracking-wider font-medium">
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            AI-Assisted Electricity Grievance Platform
          </span>
          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-on-surface text-balance">
            Your Intelligent Electricity Grievance Companion
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant text-pretty">
            One unified platform connecting consumers, distribution control room
            operators, and field technicians — with safety-first escalation and
            real-time outage visibility.
          </p>
        </section>

        <section
          aria-label="Choose your portal"
          className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg"
        >
          {ROLE_CARDS.map(({ id, href, title, subtitle, badge, Icon, accentClass, borderHover, ctaClass }) => (
            <Link
              key={id}
              href={href}
              className={`group rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex flex-col justify-between gap-6 transition-colors ${borderHover}`}
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span className={`w-11 h-11 rounded-md flex items-center justify-center ${accentClass}`}>
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider px-2 py-0.5 rounded bg-surface-container text-on-surface-variant">
                    {badge}
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <h2 className="font-headline text-headline-md text-on-surface">
                    {title}
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {subtitle}
                  </p>
                </div>
              </div>

              <span className={`inline-flex items-center gap-1.5 font-label text-label-lg font-semibold ${ctaClass}`}>
                <span>Continue</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-outline-variant font-mono text-label-sm text-on-surface-variant">
          <span>Safety rule SOP-01 active · 11 kV &amp; 33 kV feeder monitoring</span>
          <Link href="/login" className="text-primary hover:underline">
            Admin governance sign in →
          </Link>
        </div>
      </main>
    </div>
  );
}
