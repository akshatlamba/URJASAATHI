"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Headphones, Shield, UserCheck, Wrench, Zap } from "lucide-react";

const ROLE_CARDS = [
  {
    id: "consumer",
    href: "/login/consumer",
    title: "Consumer Portal",
    subtitle:
      "File grievances with voice and photos, verify via OTP, and track outages live.",
    badge: "CITIZEN APP",
    highlights: ["OTP", "Photos", "Voice"],
    Icon: UserCheck,
    iconClass: "urjasathi-portal-icon-consumer",
  },
  {
    id: "operator",
    href: "/login/operator",
    title: "Operator Portal",
    subtitle:
      "Command desk with AI triage, safety escalation, SLA risk, and outage zones.",
    badge: "CONTROL ROOM",
    highlights: ["AI Triage", "SLA", "SOP-01"],
    Icon: Headphones,
    iconClass: "urjasathi-portal-icon-operator",
  },
  {
    id: "technician",
    href: "/login/technician",
    title: "Field Technician Portal",
    subtitle:
      "View assigned jobs, navigate with street and satellite maps, run checklists, and upload proof.",
    badge: "FIELD CREW",
    highlights: ["Maps", "Checklist", "Proof"],
    Icon: Wrench,
    iconClass: "urjasathi-portal-icon-technician",
  },
] as const;

export default function WelcomePage() {
  return (
    <div className="urjasathi-login-bg relative min-h-screen text-white flex flex-col overflow-x-clip">
      {/* Warm-lamp brick wall background (matches /login & portals) */}
      <div className="fixed inset-0 pointer-events-none select-none z-0" aria-hidden="true">
        <Image
          src="/images/login-wall-desktop.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="hidden sm:block object-cover object-top"
        />
        <Image
          src="/images/login-wall-mobile.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="sm:hidden object-cover object-top"
        />
        <div className="absolute inset-0 urjasathi-login-lamp-cone" />
        <div className="absolute inset-0 urjasathi-welcome-scrim" />
      </div>

      {/* Floating Glass Header */}
      <header className="relative z-20 sticky top-0 urjasathi-welcome-header">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0 group">
            <span className="w-9 h-9 rounded-lg bg-primary text-white flex items-center justify-center shrink-0 shadow-lg">
              <Zap className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <span className="font-headline text-title-md font-bold tracking-tight block leading-none text-white">
                URJASATHI
              </span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-white/65 block mt-0.5 truncate">
                Unified Power Operations
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline-flex items-center gap-2 px-3 py-1 rounded-full urjasathi-glass-pill font-mono text-[10px] uppercase tracking-wider text-white/80">
              <span className="w-1.5 h-1.5 rounded-full urjasathi-welcome-dot" aria-hidden="true" />
              SOP-01 Active
            </span>

            <Link
              href="/login"
              className="urjasathi-welcome-cta inline-flex items-center gap-1.5 min-h-9 px-4 rounded-full font-label text-label-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>Sign in</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + Portal Picker */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-36 sm:pt-24 lg:pt-20 pb-12 lg:pb-16 flex flex-col justify-center gap-9 sm:gap-10 lg:gap-12">
        <section className="max-w-3xl mx-auto text-center flex flex-col items-center gap-4">
          <span className="urjasathi-welcome-badge inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full font-mono text-[10px] sm:text-[11px] uppercase tracking-wider font-medium">
            <Shield className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            AI-Assisted Electricity Grievance Platform
          </span>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.08] text-white text-balance">
            Your Intelligent Electricity Grievance Companion
          </h1>

          <p className="font-body text-sm sm:text-base lg:text-lg text-white/75 max-w-2xl leading-relaxed text-pretty">
            One unified platform connecting consumers, distribution control room
            operators, and field technicians — with safety-first escalation and
            real-time outage visibility.
          </p>
        </section>

        <section
          aria-label="Choose your portal"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 lg:gap-6"
        >
          {ROLE_CARDS.map(({ id, href, title, subtitle, badge, highlights, Icon, iconClass }) => (
            <Link
              key={id}
              href={href}
              className="group urjasathi-portal-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-amber"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${iconClass}`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={1.9} aria-hidden="true" />
                  </span>
                  <span className="urjasathi-portal-chip font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full">
                    {badge}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <h2 className="font-headline text-lg sm:text-xl font-semibold text-white tracking-tight">
                    {title}
                  </h2>
                  <p className="font-body text-sm text-white/70 leading-relaxed">
                    {subtitle}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-1.5">
                  {highlights.map((item) => (
                    <span
                      key={item}
                      className="font-mono text-[10px] tracking-wide px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-white/70"
                    >
                      {item}
                    </span>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="inline-flex items-center gap-1.5 font-label text-label-lg font-semibold text-white group-hover:text-electric-amber transition-colors">
                    <span>Continue</span>
                    <ArrowRight
                      className="w-4 h-4 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-white/45 group-hover:text-white/70 transition-colors">
                    Portal
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </section>
      </main>

      {/* Subtle Glass Footer */}
      <footer className="relative z-10 urjasathi-welcome-footer">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-[11px] text-white/65">
          <div className="flex items-center gap-2">
            <span
              className="w-1.5 h-1.5 rounded-full urjasathi-welcome-dot shrink-0"
              aria-hidden="true"
            />
            <span>Safety rule SOP-01 active · 11 kV &amp; 33 kV feeder monitoring</span>
          </div>
          <Link
            href="/login/admin"
            className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1 rounded-full urjasathi-glass-pill text-white/90 hover:text-white hover:border-white/45 transition-colors"
          >
            <span>Admin governance sign in</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
