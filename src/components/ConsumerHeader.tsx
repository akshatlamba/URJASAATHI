"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HelpCircle, LogOut, Menu, Phone, X, Zap } from "lucide-react";
import { useSession } from "@/lib/session-store";
import { useGrievanceStore } from "@/lib/store";
import { IllustrativeTag } from "./IllustrativeTag";
import { getUserInitials, RoleNavDrawer } from "./RoleNavDrawer";
import { SignOutConfirmModal } from "./SignOutConfirm";

export type ConsumerLang = "en" | "hi";

interface ConsumerHeaderProps {
  lang: ConsumerLang;
  onLangChange: (lang: ConsumerLang) => void;
}

export function ConsumerHeader({ lang, onLangChange }: ConsumerHeaderProps) {
  const user = useSession((s) => s.user);
  const hydrate = useSession((s) => s.hydrate);
  const complaints = useGrievanceStore((s) => s.complaints);

  const [helpOpen, setHelpOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);

  useEffect(() => {
    void hydrate();
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) void hydrate();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [hydrate]);

  const safetyCount = complaints.filter(
    (c) => c.safety_flag && c.status !== "RESOLVED"
  ).length;
  const openQueueCount = complaints.filter((c) => c.status !== "RESOLVED").length;

  return (
    <>
      <header className="bg-light-surface/85 backdrop-blur-md text-light-on-surface px-gutter-md sm:px-gutter-lg py-gutter-md sticky top-0 z-30 border-b border-light-outline-variant">
        <div className="flex items-center justify-between gap-gutter-xs sm:gap-gutter-sm min-w-0">
          <div className="flex items-center gap-gutter-xs sm:gap-gutter-sm min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shrink-0"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>

            <Link href="/file-complaint" className="flex items-center gap-gutter-xs sm:gap-gutter-sm min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded bg-light-secondary text-light-primary flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 sm:w-[18px] sm:h-[18px]" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-headline text-body-md sm:text-title-md tracking-wide uppercase text-light-on-surface truncate">
                  URJASATHI
                </span>
                <IllustrativeTag />
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-gutter-xs shrink-0">
            <div
              role="group"
              aria-label="Language selection"
              className="inline-flex items-center rounded bg-light-surface-container-low p-0.5 border border-light-outline-variant"
            >
              <button
                type="button"
                aria-pressed={lang === "en"}
                onClick={() => onLangChange("en")}
                className={`px-1.5 sm:px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change ${
                  lang === "en"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface"
                }`}
              >
                English
              </button>
              <button
                type="button"
                aria-pressed={lang === "hi"}
                onClick={() => onLangChange("hi")}
                className={`px-1.5 sm:px-gutter-sm py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change ${
                  lang === "hi"
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface"
                }`}
              >
                हिन्दी
              </button>
            </div>

            <button
              type="button"
              aria-label={lang === "hi" ? "सहायता और हेल्पलाइन" : "Help and helpline"}
              aria-expanded={helpOpen}
              onClick={() => setHelpOpen((prev) => !prev)}
              className="inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low shrink-0"
            >
              <HelpCircle className="w-4 h-4 sm:w-[18px] sm:h-[18px]" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Sign out"
              title={`Sign out (${user?.name ?? "Consumer"})`}
              onClick={() => setSignOutOpen(true)}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-mono text-label-sm shrink-0"
            >
              {user ? getUserInitials(user.name) : <LogOut className="w-4 h-4" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {helpOpen ? (
        <div
          role="dialog"
          aria-label="Utility Helpline"
          className="mx-gutter-lg mt-gutter-md bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex items-start justify-between gap-gutter-md shadow-md"
        >
          <div className="flex items-start gap-gutter-sm">
            <Phone className="w-4 h-4 text-light-secondary mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="font-label text-label-lg text-light-on-surface">
                {lang === "hi"
                  ? "24×7 बिजली सहायता हेल्पलाइन"
                  : "24×7 Electricity Helpline"}
              </p>
              <p className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                1912 (Control Room) • 112 (Emergency)
              </p>
              <div className="flex items-center gap-gutter-md mt-1">
                <Link
                  href="/my-complaints"
                  className="font-label text-label-sm text-light-secondary underline"
                >
                  {lang === "hi" ? "मेरी शिकायतें" : "My complaints"}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setHelpOpen(false);
                    setSignOutOpen(true);
                  }}
                  className="font-label text-label-sm text-light-error underline"
                >
                  {lang === "hi" ? "साइन आउट" : "Sign out"}
                </button>
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close help"
            onClick={() => setHelpOpen(false)}
            className="text-light-on-surface-variant hover:text-light-on-surface"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <RoleNavDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        user={user}
        safetyCount={safetyCount}
        queueCount={openQueueCount}
        onRequestSignOut={() => setSignOutOpen(true)}
      />

      <SignOutConfirmModal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
      />
    </>
  );
}
