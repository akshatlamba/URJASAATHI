"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Calendar,
  FolderKanban,
  Home,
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

const CONSUMER_TABS = [
  { href: "/home", label: "Home", Icon: Home, match: ["/home"] },
  {
    href: "/my-complaints",
    label: "Complaints",
    Icon: FolderKanban,
    match: ["/my-complaints", "/file-complaint", "/track/"],
  },
  {
    href: "/interruptions",
    label: "Interruptions",
    Icon: Calendar,
    match: ["/interruptions", "/outage-map", "/notifications"],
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

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-surface-card/90 backdrop-blur-md border-b border-outline-variant">
        <div className="max-w-lg mx-auto px-gutter-md h-14 flex items-center justify-between gap-gutter-sm">
          <Link href="/home" className="flex items-center gap-2 min-w-0">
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

            <Link
              href="/notifications"
              aria-label="Service notifications"
              className="w-9 h-9 rounded border border-outline-variant bg-surface-card flex items-center justify-center text-on-surface hover:bg-surface-container relative"
            >
              <Bell className="w-4 h-4" aria-hidden="true" />
              <span
                className="w-2 h-2 rounded-full bg-error absolute top-1.5 right-1.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area (mobile-first single column centered on desktop) */}
      <div className="flex-1 w-full max-w-lg mx-auto pb-20 flex flex-col">
        {children}
      </div>

      {/* Fixed Bottom Navigation */}
      <nav
        aria-label="Consumer navigation"
        className="fixed bottom-0 inset-x-0 z-30 bg-surface-card/95 backdrop-blur-md border-t border-outline-variant"
      >
        <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
          {CONSUMER_TABS.map(({ href, label, Icon, match }) => {
            const active = match.some((p) =>
              p.endsWith("/") ? pathname.startsWith(p) : pathname === p
            );
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center justify-center gap-0.5 font-label text-[11px] transition-colors ${
                  active
                    ? "text-primary font-semibold"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span
                  className={`px-3 py-1 rounded-full transition-colors ${
                    active ? "bg-primary-container text-on-primary-container" : ""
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

      <SignOutConfirmModal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
      />
    </div>
  );
}
