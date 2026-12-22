"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  FolderKanban,
  Home,
  Map,
  Moon,
  Plus,
  Sun,
  UserCircle,
  Zap,
} from "lucide-react";
import { useSession } from "@/lib/session-store";
import type { ConsumerLang } from "./ConsumerHeader";
import { SignOutConfirmModal } from "./SignOutConfirm";

interface ConsumerShellProps {
  lang?: ConsumerLang;
  onLangChange?: (lang: ConsumerLang) => void;
  title?: string;
  children: React.ReactNode;
}

const LEFT_TABS = [
  { href: "/home", label: "Home", Icon: Home, match: ["/home"] },
  {
    href: "/my-complaints",
    label: "Complaints",
    Icon: FolderKanban,
    match: ["/my-complaints", "/track/"],
  },
] as const;

const RIGHT_TABS = [
  {
    href: "/interruptions",
    label: "Schedule",
    Icon: Calendar,
    match: ["/interruptions", "/outage-map", "/notifications"],
  },
  { href: "/profile", label: "Profile", Icon: UserCircle, match: ["/profile"] },
] as const;

const DESKTOP_NAV = [
  { href: "/home", label: "Home", Icon: Home, match: ["/home"] },
  {
    href: "/my-complaints",
    label: "Complaints",
    Icon: FolderKanban,
    match: ["/my-complaints", "/track/"],
  },
  { href: "/outage-map", label: "Outage Map", Icon: Map, match: ["/outage-map"] },
  {
    href: "/interruptions",
    label: "Schedule",
    Icon: Calendar,
    match: ["/interruptions"],
  },
  { href: "/profile", label: "Profile", Icon: UserCircle, match: ["/profile"] },
] as const;

export function ConsumerShell({
  lang = "en",
  onLangChange,
  title,
  children,
}: ConsumerShellProps) {
  const pathname = usePathname();
  const hydrate = useSession((s) => s.hydrate);
  const [signOutOpen, setSignOutOpen] = useState(false);
  // Default to dark warm-lamp glass theme so transitioning from /login feels seamless
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("urjasathi_consumer_theme");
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
          "urjasathi_consumer_theme",
          next ? "dark" : "light"
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const hideFloatingBar = pathname === "/file-complaint";

  return (
    <div
      className={`min-h-screen text-on-surface flex flex-col transition-colors duration-200 ${
        darkMode ? "dark urjasathi-consumer-dark" : "bg-surface"
      }`}
    >
      {/* Responsive Top Bar: compact on mobile/tablet, full horizontal nav on laptop/desktop (lg+) */}
      <header className="urjasathi-consumer-header sticky top-0 z-30 bg-surface-card/90 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-lg md:max-w-3xl lg:max-w-6xl mx-auto px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <Link href="/home" className="flex items-center gap-2.5 min-w-0 shrink-0">
            <span className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <span className="font-headline text-label-lg font-bold tracking-wide text-on-surface block truncate">
                {title ?? "URJASATHI"}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant block">
                Consumer Portal
              </span>
            </div>
          </Link>

          {/* Laptop/Desktop Horizontal Navigation */}
          <nav
            aria-label="Desktop consumer navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {DESKTOP_NAV.map(({ href, label, Icon, match }) => {
              const active = match.some((p) =>
                p.endsWith("/") ? pathname.startsWith(p) : pathname === p
              );
              return (
                <Link
                  key={href}
                  href={href}
                  className={`inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full font-label text-label-sm transition-colors whitespace-nowrap ${
                    active
                      ? "bg-primary-container text-on-primary-container font-semibold"
                      : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {onLangChange ? (
              <div
                role="group"
                aria-label="Language toggle"
                className="inline-flex rounded border border-outline-variant bg-surface-container p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={lang === "en"}
                  onClick={() => onLangChange("en")}
                  className={`px-2 py-0.5 rounded-sm font-label text-[11px] transition-colors ${
                    lang === "en"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant"
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  aria-pressed={lang === "hi"}
                  onClick={() => onLangChange("hi")}
                  className={`px-2 py-0.5 rounded-sm font-label text-[11px] transition-colors ${
                    lang === "hi"
                      ? "bg-primary text-on-primary"
                      : "text-on-surface-variant"
                  }`}
                >
                  हिं
                </button>
              </div>
            ) : null}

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

            <Link
              href="/notifications"
              aria-label="Service notifications"
              className="w-9 h-9 rounded-full border border-outline-variant bg-surface-card flex items-center justify-center text-on-surface hover:bg-surface-container relative"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              <span
                className="w-2 h-2 rounded-full bg-error absolute top-1.5 right-1.5"
                aria-hidden="true"
              />
            </Link>

            {/* Primary CTA on Laptop/Desktop (replaces floating "+" pill) */}
            {!hideFloatingBar ? (
              <Link
                href="/file-complaint"
                className="hidden lg:inline-flex items-center gap-1.5 min-h-9 px-4 rounded-full bg-primary text-on-primary font-label text-label-sm font-semibold hover:opacity-90 whitespace-nowrap transition-opacity"
              >
                <Plus className="w-4 h-4" strokeWidth={2.25} aria-hidden="true" />
                <span>File Complaint</span>
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {/* Main Content Area: responsive across mobile -> tablet -> laptop/desktop */}
      <div
        className={`flex-1 w-full max-w-lg md:max-w-3xl lg:max-w-6xl mx-auto flex flex-col ${
          hideFloatingBar ? "lg:pb-10" : "pb-28 lg:pb-10"
        }`}
      >
        {children}
      </div>

      {/* Compact Notched Floating Cradle Bottom Bar with Centered "+" (mobile & tablet only) */}
      {!hideFloatingBar ? (
        <div className="lg:hidden fixed bottom-2 inset-x-3 z-30 pointer-events-none flex justify-center">
          <div className="urjasathi-notch-bar-bg relative w-full max-w-sm pointer-events-auto drop-shadow-[0_-3px_12px_rgba(15,23,42,0.09)]">
            {/* Continuous 3-piece notched bar background (zero horizontal distortion at any width) */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[58px] flex items-end pointer-events-none"
            >
              <div className="flex-1 h-[58px] bg-surface-card rounded-l-[24px] border-t border-l border-b border-outline-variant/60" />
              <svg
                width="88"
                height="58"
                viewBox="0 0 88 58"
                fill="none"
                className="shrink-0 -mx-px block"
              >
                <path
                  d="M 0 0 H 6 C 13 0 15 6 16 14 A 28 28 0 0 0 72 14 C 73 6 75 0 82 0 H 88 V 58 H 0 Z"
                  fill="rgb(var(--color-surface-card))"
                />
                <path
                  d="M 0 0.5 H 6 C 13 0.5 15 6.5 16 14 A 28 28 0 0 0 72 14 C 73 6.5 75 0.5 82 0.5 H 88"
                  stroke="rgb(var(--color-outline-variant))"
                  strokeOpacity="0.6"
                  strokeWidth="1"
                />
                <path
                  d="M 0 57.5 H 88"
                  stroke="rgb(var(--color-outline-variant))"
                  strokeOpacity="0.6"
                  strokeWidth="1"
                />
              </svg>
              <div className="flex-1 h-[58px] bg-surface-card rounded-r-[24px] border-t border-r border-b border-outline-variant/60" />
            </div>

            {/* Navigation Items & Centered Circular FAB */}
            <nav
              aria-label="Consumer navigation"
              className="relative h-[58px] flex items-center px-1.5"
            >
              {/* Left 2 tabs */}
              <div className="flex-1 grid grid-cols-2 items-center">
                {LEFT_TABS.map(({ href, label, Icon, match }) => {
                  const active = match.some((p) =>
                    p.endsWith("/") ? pathname.startsWith(p) : pathname === p
                  );
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`flex flex-col items-center justify-center gap-0.5 py-1 font-label text-[10px] transition-colors ${
                        active
                          ? "text-on-surface font-semibold"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      <Icon
                        className="w-[18px] h-[18px]"
                        strokeWidth={active ? 2.4 : 1.75}
                        fill={active ? "currentColor" : "none"}
                        aria-hidden="true"
                      />
                      <span className="leading-none">{label}</span>
                    </Link>
                  );
                })}
              </div>

              {/* Exact 88px concentric cradle spacer + compact floating "+" button */}
              <div className="w-[88px] shrink-0 relative h-full flex items-start justify-center">
                <Link
                  href="/file-complaint"
                  aria-label="File new complaint"
                  title="File new complaint"
                  className="-mt-[8px] w-11 h-11 rounded-full bg-primary text-on-primary shadow-[0_6px_14px_rgba(0,95,175,0.32)] flex items-center justify-center hover:opacity-95 active:scale-95 transition-all"
                >
                  <Plus className="w-5 h-5" strokeWidth={2.1} aria-hidden="true" />
                </Link>
              </div>

              {/* Right 2 tabs */}
              <div className="flex-1 grid grid-cols-2 items-center">
                {RIGHT_TABS.map(({ href, label, Icon, match }) => {
                  const active = match.some((p) =>
                    p.endsWith("/") ? pathname.startsWith(p) : pathname === p
                  );
                  return (
                    <Link
                      key={href}
                      href={href}
                      className={`flex flex-col items-center justify-center gap-0.5 py-1 font-label text-[10px] transition-colors ${
                        active
                          ? "text-on-surface font-semibold"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      <Icon
                        className="w-[18px] h-[18px]"
                        strokeWidth={active ? 2.4 : 1.75}
                        aria-hidden="true"
                      />
                      <span className="leading-none">{label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>
        </div>
      ) : null}

      <SignOutConfirmModal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
      />
    </div>
  );
}
