"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LogOut, Zap } from "lucide-react";
import { isNavItemActive, ROLE_NAV_CONFIG } from "@/lib/nav";
import type { Role, User } from "@/lib/types";
import { getUserInitials } from "./RoleNavDrawer";

const SIDEBAR_STORAGE_KEY = "urjasathi_sidebar_collapsed";

interface RoleSidebarProps {
  role: Role;
  user: User | null;
  safetyCount: number;
  openQueueCount: number;
  pulseSafety?: boolean;
  onRequestSignOut: () => void;
}

export function RoleSidebar({
  role,
  user,
  safetyCount,
  openQueueCount,
  pulseSafety = false,
  onRequestSignOut,
}: RoleSidebarProps) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<boolean>(true);
  const [sidebarReady, setSidebarReady] = useState<boolean>(false);

  useEffect(() => {
    let initialExpanded =
      typeof window !== "undefined" ? window.innerWidth >= 1280 : true;
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "true") initialExpanded = false;
      else if (saved === "false") initialExpanded = true;
    } catch {
      // Ignore storage errors
    }
    setExpanded(initialExpanded);
    setSidebarReady(true);
  }, []);

  const toggleSidebar = () => {
    setExpanded((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(!next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "[" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const sections = ROLE_NAV_CONFIG[role];
  const initials = getUserInitials(user?.name);
  const subLabel = user?.office ?? user?.consumer_account ?? "Sector 14";

  return (
    <aside
      aria-label="Sidebar navigation"
      data-expanded={expanded ? "true" : "false"}
      className={`urjasathi-ops-sidebar hidden md:flex shrink-0 bg-light-secondary text-light-on-secondary flex-col justify-between border-r border-light-secondary sticky top-0 h-screen ${
        expanded ? "w-[240px]" : "w-[56px]"
      } ${
        sidebarReady
          ? "transition-[width] duration-200 ease-out motion-reduce:transition-none"
          : ""
      }`}
    >
      {/* Top Brand + Collapse Toggle + Role-Based Nav */}
      <div className="p-2 flex flex-col gap-gutter-lg min-h-0">
        <div className="flex items-center justify-between gap-gutter-xs px-1 py-1">
          <Link
            href={sections[0]?.items[0]?.href ?? "/dashboard"}
            className="flex items-center gap-gutter-sm min-w-0 rounded focus-visible:outline-white"
          >
            <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </div>
            {expanded ? (
              <div className="flex flex-col min-w-0 whitespace-nowrap">
                <span className="font-headline text-headline-md tracking-wider uppercase text-light-on-secondary">
                  URJASATHI
                </span>
                <span className="font-mono text-label-sm text-light-outline">
                  Control Desk
                </span>
              </div>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={expanded}
            aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
            title={expanded ? "Collapse sidebar ([)" : "Expand sidebar ([)"}
            className="w-7 h-7 rounded flex items-center justify-center text-light-outline hover:text-light-on-secondary hover:bg-white/10 shrink-0 focus-visible:outline-white"
          >
            {expanded ? (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className="flex flex-col gap-gutter-md" aria-label="Main menu">
          {sections.map((group) => (
            <div key={group.section} className="flex flex-col gap-1">
              {expanded ? (
                <span className="px-2.5 font-label text-label-sm uppercase tracking-wider text-light-outline whitespace-nowrap">
                  {group.section}
                </span>
              ) : null}
              {group.items.map((item) => {
                const Icon = item.Icon;
                const active = isNavItemActive(pathname, item);
                const isSafety = item.badgeType === "safety";
                const isQueue = item.badgeType === "queue";

                return (
                  <div key={item.id} className="relative group/nav">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      aria-label={
                        !expanded
                          ? isSafety && safetyCount > 0
                            ? `${item.label} (${safetyCount} active)`
                            : item.label
                          : undefined
                      }
                      className={`flex items-center ${
                        expanded ? "justify-between px-2.5" : "justify-center px-0"
                      } gap-gutter-sm h-10 rounded transition-colors duration-state-change focus-visible:outline-white ${
                        active
                          ? "border-l-[3px] border-l-light-primary bg-light-primary-container text-light-secondary"
                          : "text-light-on-secondary hover:bg-white/10"
                      }`}
                    >
                      <span className="flex items-center gap-gutter-md min-w-0">
                        <span className="relative inline-flex items-center justify-center shrink-0">
                          <Icon
                            className={`w-[18px] h-[18px] ${
                              !active && isSafety ? "text-light-error" : ""
                            }`}
                            strokeWidth={1.6}
                            aria-hidden="true"
                          />
                          {!expanded && isSafety && safetyCount > 0 ? (
                            <span
                              data-testid="collapsed-safety-badge"
                              className={`absolute -top-2 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-light-error text-light-on-error font-mono text-[10px] leading-4 text-center tabular-nums ${
                                pulseSafety ? "animate-safety-pulse" : ""
                              }`}
                            >
                              {safetyCount}
                            </span>
                          ) : null}
                        </span>

                        {expanded ? (
                          <span className="font-label text-label-lg whitespace-nowrap truncate">
                            {item.label}
                          </span>
                        ) : null}
                      </span>

                      {expanded && isSafety && safetyCount > 0 ? (
                        <span
                          data-testid="expanded-safety-badge"
                          className={`px-1.5 py-0.5 rounded-full bg-light-error text-light-on-error font-mono text-label-sm tabular-nums ${
                            pulseSafety ? "animate-safety-pulse" : ""
                          }`}
                        >
                          {safetyCount}
                        </span>
                      ) : expanded && isQueue ? (
                        <span className="font-mono text-label-sm tabular-nums">
                          {openQueueCount}
                        </span>
                      ) : null}
                    </Link>

                    {!expanded ? (
                      <div
                        role="tooltip"
                        className="pointer-events-none opacity-0 group-hover/nav:opacity-100 group-focus-within/nav:opacity-100 transition-opacity duration-state-change absolute left-full top-1/2 -translate-y-1/2 ml-2 z-50 px-2.5 py-1 rounded bg-light-secondary text-light-on-secondary border border-white/15 font-label text-label-sm whitespace-nowrap shadow-md"
                      >
                        {item.label}
                        {isSafety && safetyCount > 0 ? ` (${safetyCount})` : ""}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Pinned User Block + Sign Out */}
      <div className="p-2 border-t border-white/10 flex flex-col gap-gutter-sm">
        <div className="relative group/user">
          <div
            className={`flex items-center ${
              expanded ? "gap-gutter-sm px-1.5" : "justify-center"
            } py-1`}
          >
            <div className="w-9 h-9 rounded bg-white/10 text-light-on-secondary flex items-center justify-center font-mono text-label-sm shrink-0">
              {initials}
            </div>
            {expanded ? (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="font-label text-label-lg text-light-on-secondary truncate">
                    {user?.name ?? "Signed In"}
                  </p>
                  <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[10px] uppercase text-light-primary shrink-0">
                    {role}
                  </span>
                </div>
                <p className="font-mono text-label-sm text-light-outline truncate">
                  {subLabel}
                </p>
              </div>
            ) : null}
          </div>
          {!expanded ? (
            <div
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover/user:opacity-100 transition-opacity duration-state-change absolute left-full top-1/2 -translate-y-1/2 ml-2 z-50 px-2.5 py-1 rounded bg-light-secondary text-light-on-secondary border border-white/15 font-label text-label-sm whitespace-nowrap shadow-md"
            >
              {user?.name ?? "Signed In"} • {role}
            </div>
          ) : null}
        </div>

        <div className="relative group/signout">
          <button
            type="button"
            onClick={onRequestSignOut}
            aria-label={!expanded ? "Sign out" : undefined}
            className={`w-full h-9 rounded flex items-center ${
              expanded ? "gap-gutter-md px-2.5" : "justify-center"
            } text-light-on-secondary hover:bg-white/10 font-label text-label-sm transition-colors duration-state-change focus-visible:outline-white`}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            {expanded ? <span>Sign out</span> : null}
          </button>
          {!expanded ? (
            <div
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover/signout:opacity-100 group-focus-within/signout:opacity-100 transition-opacity duration-state-change absolute left-full top-1/2 -translate-y-1/2 ml-2 z-50 px-2.5 py-1 rounded bg-light-secondary text-light-on-secondary border border-white/15 font-label text-label-sm whitespace-nowrap shadow-md"
            >
              Sign out
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
