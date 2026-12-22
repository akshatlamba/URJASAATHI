"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Calendar, MapPin, Moon, Sun, UserCircle, Wrench, Zap } from "lucide-react";
import { useSession } from "@/lib/session-store";

const TECH_TABS = [
  { href: "/technician", label: "My Tasks", Icon: Wrench },
  { href: "/technician/schedule", label: "Schedule", Icon: Calendar },
  { href: "/technician/map", label: "Map", Icon: MapPin },
  { href: "/technician/profile", label: "Profile", Icon: UserCircle },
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
  // Default to warm-lamp dark glassmorphic theme matching /login and Consumer
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("urjasathi_tech_theme");
      if (saved === "light") setDarkMode(false);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          "urjasathi_tech_theme",
          next ? "dark" : "light"
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const isActive = (href: string) =>
    href === "/technician"
      ? pathname === "/technician" || pathname.startsWith("/technician/tasks/")
      : pathname.startsWith(href);

  return (
    <div
      className={`min-h-screen text-on-surface flex flex-col transition-colors duration-200 ${
        darkMode ? "dark urjasathi-consumer-dark" : "bg-surface"
      }`}
    >
      <header className="urjasathi-consumer-header sticky top-0 z-30 bg-surface-card/90 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-lg md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-3">
          <Link href="/technician" className="flex items-center gap-2 min-w-0 shrink-0">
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

          <nav
            aria-label="Desktop technician navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {TECH_TABS.map(({ href, label, Icon }) => {
              const active = isActive(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full font-label text-label-sm transition-colors ${
                    active
                      ? "bg-secondary-container text-on-secondary-container font-semibold"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="w-9 h-9 rounded-full border border-outline-variant bg-surface-card flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors"
            >
              {darkMode ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-mono text-[10px] uppercase font-semibold shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-success" /> On Duty
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-lg md:max-w-3xl lg:max-w-6xl xl:max-w-7xl mx-auto pb-24 lg:pb-10 flex flex-col">
        {children}
      </div>

      {/* Mobile / Tablet Floating Pill Nav */}
      <div className="lg:hidden fixed bottom-4 inset-x-3 z-30 pointer-events-none">
        <nav
          aria-label="Technician navigation"
          className="pointer-events-auto max-w-md mx-auto h-16 px-2 rounded-full bg-surface-card/95 backdrop-blur-md border border-outline-variant shadow-lg grid grid-cols-4 items-center"
        >
          {TECH_TABS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 font-label text-[11px] transition-colors ${
                  active
                    ? "text-secondary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <Icon
                  className="w-5 h-5"
                  strokeWidth={active ? 2.2 : 1.75}
                  aria-hidden="true"
                />
                <span className="leading-none">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
