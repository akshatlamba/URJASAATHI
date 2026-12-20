"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Calendar, MapPin, UserCircle, Wrench, Zap } from "lucide-react";
import { useSession } from "@/lib/session-store";

const TECH_TABS = [
  {
    href: "/technician",
    label: "My Tasks",
    Icon: Wrench,
    match: ["/technician", "/technician/tasks/"],
    exact: true,
  },
  {
    href: "/technician/schedule",
    label: "Schedule",
    Icon: Calendar,
    match: ["/technician/schedule"],
  },
  {
    href: "/technician/map",
    label: "Map",
    Icon: MapPin,
    match: ["/technician/map"],
  },
  {
    href: "/technician/profile",
    label: "Profile",
    Icon: UserCircle,
    match: ["/technician/profile"],
  },
] as const;

export function TechnicianShell({
  title,
  children,
}: {
  title?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const hydrate = useSession((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <header className="sticky top-0 z-30 bg-surface-card/90 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-lg mx-auto px-gutter-md h-14 flex items-center justify-between gap-2">
          <Link href="/technician" className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded bg-secondary text-on-secondary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <span className="font-headline text-label-lg font-bold text-on-surface block truncate">
                {title ?? "URJASATHI Field"}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant block">
                Technician App
              </span>
            </div>
          </Link>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-mono text-[10px] uppercase font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-success" /> On Duty
          </span>
        </div>
      </header>

      <div className="flex-1 w-full max-w-lg mx-auto pb-20 flex flex-col">
        {children}
      </div>

      <nav
        aria-label="Technician navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-surface-card/95 backdrop-blur-md border-t border-outline-variant"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
          {TECH_TABS.map((tab) => {
            const { href, label, Icon } = tab;
            const active =
              href === "/technician"
                ? pathname === "/technician" ||
                  pathname.startsWith("/technician/tasks/")
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 font-label text-[11px] transition-colors ${
                  active
                    ? "text-secondary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active
                      ? "bg-secondary-container text-on-secondary-container"
                      : ""
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
