"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, LogOut, Menu, Moon, Sun } from "lucide-react";
import { useSession } from "@/lib/session-store";
import { useGrievanceStore } from "@/lib/store";
import { IllustrativeTag } from "./IllustrativeTag";
import { getUserInitials, RoleNavDrawer } from "./RoleNavDrawer";
import { RoleSidebar } from "./RoleSidebar";
import { SignOutConfirmModal } from "./SignOutConfirm";

interface AppShellProps {
  title: string;
  headerLeft?: React.ReactNode;
  titleBadge?: React.ReactNode;
  headerRight?: React.ReactNode;
  headerBottom?: React.ReactNode;
  topStrip?: React.ReactNode;
  illustrativePosition?: "left" | "right";
  contentMaxWidthClass?: string;
  children: React.ReactNode;
}

export function AppShell({
  title,
  headerLeft,
  titleBadge,
  headerRight,
  headerBottom,
  topStrip,
  illustrativePosition = "left",
  contentMaxWidthClass = "max-w-[1600px]",
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const complaints = useGrievanceStore((s) => s.complaints);
  const lastSafetyPulseAt = useGrievanceStore((s) => s.lastSafetyPulseAt);

  const user = useSession((s) => s.user);
  const hydrate = useSession((s) => s.hydrate);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false);
  const [pulseSafety, setPulseSafety] = useState(false);
  // Default to warm-lamp dark glassmorphic theme matching /login and Consumer
  const [darkTheme, setDarkTheme] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("urjasathi_ops_theme_v3");
      if (saved === "light") setDarkTheme(false);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    setDarkTheme((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("urjasathi_ops_theme_v3", next ? "dark" : "light");
      } catch {
        // ignore storage errors
      }
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event("urjasathi-theme-change"));
      });
      return next;
    });
  };

  useEffect(() => {
    void hydrate();
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) void hydrate();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [hydrate]);

  useEffect(() => {
    if (!lastSafetyPulseAt) return;
    setPulseSafety(true);
    const timer = setTimeout(() => setPulseSafety(false), 3000);
    return () => clearTimeout(timer);
  }, [lastSafetyPulseAt]);

  const openQueueCount = complaints.filter((c) => c.status !== "RESOLVED").length;
  const safetyCount = complaints.filter(
    (c) => c.safety_flag && c.status !== "RESOLVED"
  ).length;

  const role =
    user?.role ??
    (pathname.startsWith("/admin/")
      ? "ADMIN"
      : pathname === "/file-complaint" ||
          pathname === "/my-complaints" ||
          pathname.startsWith("/track/")
        ? "CONSUMER"
        : "OPERATOR");
  const initials = getUserInitials(user?.name);
  const subLabel = user?.office ?? user?.consumer_account ?? "Sector 14";

  return (
    <div
      data-theme-shell="ops"
      className={`min-h-screen flex flex-col text-on-surface transition-colors duration-200 overflow-x-clip ${
        darkTheme ? "dark urjasathi-consumer-dark" : "bg-surface"
      }`}
    >
      {topStrip}

      <div className="flex-1 flex min-h-0">
        <RoleSidebar
          role={role}
          user={user}
          safetyCount={safetyCount}
          openQueueCount={openQueueCount}
          pulseSafety={pulseSafety}
          onRequestSignOut={() => setSignOutConfirmOpen(true)}
        />

        <RoleNavDrawer
          open={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
          user={user}
          safetyCount={safetyCount}
          queueCount={openQueueCount}
          onRequestSignOut={() => setSignOutConfirmOpen(true)}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <header
            className={`urjasathi-consumer-header bg-light-surface/85 backdrop-blur-md border-b border-light-outline-variant px-gutter-md lg:px-gutter-xl ${
              headerBottom ? "pt-gutter-sm lg:pt-gutter-md pb-0" : "py-gutter-sm lg:py-gutter-md"
            } sticky ${topStrip ? "top-0 lg:top-[37px]" : "top-0"} z-30 flex flex-col gap-gutter-sm lg:gap-gutter-md`}
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
              <div className="flex flex-wrap items-center gap-gutter-sm lg:gap-gutter-md min-w-0">
                <button
                  type="button"
                  aria-label="Open navigation menu"
                  onClick={() => setMobileMenuOpen(true)}
                  className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shrink-0"
                >
                  <Menu className="w-4 h-4" aria-hidden="true" />
                </button>
                {headerLeft}
                <h1 className="font-headline text-title-md sm:text-headline-md lg:text-headline-lg uppercase text-light-on-surface truncate">
                  {title}
                </h1>
                {titleBadge}
                {illustrativePosition === "left" ? <IllustrativeTag /> : null}
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                {headerRight}
                {illustrativePosition === "right" ? <IllustrativeTag /> : null}

                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={darkTheme ? "Switch to light mode" : "Switch to dark mode"}
                  title={darkTheme ? "Light mode" : "Dark mode"}
                  className="w-9 h-9 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-surface-container-high inline-flex items-center justify-center transition-colors"
                >
                  {darkTheme ? (
                    <Sun className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Moon className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>

                <div className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    onClick={() => setUserMenuOpen((v) => !v)}
                    className="inline-flex items-center gap-gutter-xs min-h-9 px-2.5 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low"
                  >
                    <span className="w-6 h-6 rounded bg-light-secondary text-light-on-secondary font-mono text-[11px] flex items-center justify-center">
                      {initials}
                    </span>
                    <span className="hidden sm:inline font-label text-label-sm">
                      {user?.name ?? "Account"}
                    </span>
                    <ChevronDown
                      className="w-3.5 h-3.5 text-light-on-surface-variant"
                      aria-hidden="true"
                    />
                  </button>

                  {userMenuOpen ? (
                    <div
                      role="menu"
                      aria-label="User menu"
                      className="absolute right-0 mt-1.5 w-56 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-sm shadow-lg z-40 flex flex-col gap-1"
                    >
                      <div className="px-gutter-sm py-1.5 border-b border-light-outline-variant">
                        <p className="font-label text-label-sm text-light-on-surface truncate">
                          {user?.name ?? "Signed In"}
                        </p>
                        <p className="font-mono text-[11px] text-light-on-surface-variant truncate">
                          {role} • {subLabel}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          setSignOutConfirmOpen(true);
                        }}
                        className="w-full px-gutter-sm py-1.5 rounded text-left flex items-center gap-gutter-sm text-light-error hover:bg-light-error-container font-label text-label-sm"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
            {headerBottom}
          </header>

          <main
            className={`flex-1 p-gutter-md lg:p-gutter-xl ${contentMaxWidthClass} w-full mx-auto flex flex-col gap-gutter-lg lg:gap-gutter-xl min-w-0`}
          >
            {children}
          </main>
        </div>
      </div>

      <SignOutConfirmModal
        open={signOutConfirmOpen}
        onClose={() => setSignOutConfirmOpen(false)}
      />
    </div>
  );
}
