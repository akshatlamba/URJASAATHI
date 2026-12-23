"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Headphones, UserCheck, Wrench } from "lucide-react";
import { UrjasathiLogo } from "@/components/UrjasathiLogo";

const ROLE_CARDS = [
  {
    index: "01",
    id: "consumer",
    href: "/login/consumer",
    title: "Consumer",
    scope: "CITIZEN",
    subtitle: "File grievances with OTP and photos, confirm repairs, and track supply live.",
    Icon: UserCheck,
  },
  {
    index: "02",
    id: "operator",
    href: "/login/operator",
    title: "Operator",
    scope: "CONTROL DESK",
    subtitle: "Review AI triage, enforce safety priority, monitor SLA risk, and dispatch crews.",
    Icon: Headphones,
  },
  {
    index: "03",
    id: "technician",
    href: "/login/technician",
    title: "Field Technician",
    scope: "FIELD CREW",
    subtitle: "Follow jobs, navigate feeder sites, run checklists, and upload proof.",
    Icon: Wrench,
  },
] as const;

export default function WelcomePage() {
  return (
    <div className="urjasathi-login-bg urjasathi-welcome-root relative min-h-screen text-white flex flex-col overflow-x-clip">
      {/* Subtle architectural brick backdrop with refined ambient glow */}
      <div className="fixed inset-0 pointer-events-none select-none z-0" aria-hidden="true">
        <Image
          src="/images/login-wall-desktop.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="hidden sm:block object-cover object-center opacity-70"
        />
        <Image
          src="/images/login-wall-mobile.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="sm:hidden object-cover object-top opacity-75"
        />
        <div className="absolute inset-0 urjasathi-welcome-scrim" />
      </div>

      {/* Minimal Header */}
      <header className="relative z-20 sticky top-0 urjasathi-welcome-header">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <UrjasathiLogo size={38} variant="dark" />
            <div className="min-w-0 leading-none">
              <span className="font-headline text-[15px] font-semibold tracking-[0.06em] text-white block">
                URJASATHI
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/55 block mt-1 truncate">
                Unified Power Operations
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-5 shrink-0">
            <Link
              href="/login/admin"
              className="hidden md:inline-flex items-center gap-1 font-label text-[13px] text-white/70 hover:text-white transition-colors"
            >
              <span>Admin Governance</span>
            </Link>
            <Link
              href="/login"
              className="urjasathi-welcome-cta inline-flex items-center gap-1.5 h-9 px-4 rounded-lg font-label text-[13px] font-semibold transition-colors whitespace-nowrap"
            >
              <span>Sign in</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content: balanced hero w/ large emblem + 3 equal cards (no footer) */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 pt-28 sm:pt-12 lg:py-8 pb-10 flex flex-col justify-center gap-9 lg:gap-12">
        <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div className="max-w-2xl flex flex-col gap-4">
            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-electric-amber/90">
              <span className="w-6 h-px bg-electric-amber/70 shrink-0" aria-hidden="true" />
              <span>Electricity Grievance Intelligence</span>
            </div>

            <h1 className="font-display text-[32px] sm:text-[46px] lg:text-[52px] font-semibold tracking-[-0.03em] leading-[1.06] text-white text-balance">
              From complaint to verified resolution.
            </h1>

            <p className="font-body text-[15px] sm:text-[16px] text-white/68 max-w-xl leading-relaxed text-pretty">
              One platform connecting consumers, control-room operators, and field
              crews with safety-first triage, SLA visibility, and auditable closure.
            </p>
          </div>

          {/* Right-side hero brand emblem illuminated under the overhead lamp */}
          <div className="hidden md:flex items-center justify-center shrink-0 pr-2 lg:pr-8 relative">
            <div
              aria-hidden="true"
              className="absolute w-52 h-52 rounded-full urjasathi-hero-emblem-glow pointer-events-none"
            />
            <UrjasathiLogo
              size={208}
              variant="dark"
              className="relative drop-shadow-[0_16px_38px_rgba(2,10,24,0.55)]"
            />
          </div>
        </section>

        <section
          aria-label="Choose your workspace"
          className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-5"
        >
          {ROLE_CARDS.map(({ index, id, href, title, scope, subtitle, Icon }) => (
            <Link
              key={id}
              href={href}
              className="group urjasathi-portal-card rounded-xl p-6 flex flex-col justify-between gap-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-electric-amber"
            >
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="urjasathi-portal-icon w-10 h-10 rounded-lg flex items-center justify-center shrink-0">
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/45">
                    {index} / {scope}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <h2 className="font-headline text-[19px] font-semibold tracking-[-0.015em] text-white">
                    {title}
                  </h2>
                  <p className="font-body text-[13.5px] text-white/65 leading-relaxed">
                    {subtitle}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex items-center justify-between">
                <span className="font-label text-[13px] font-medium text-white/90 group-hover:text-white transition-colors">
                  Open workspace
                </span>
                <ArrowUpRight
                  className="w-4 h-4 text-white/45 group-hover:text-electric-amber group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
                  aria-hidden="true"
                />
              </div>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}
