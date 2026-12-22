"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { LogOut, X, Zap } from "lucide-react";
import { isNavItemActive, ROLE_NAV_CONFIG } from "@/lib/nav";
import type { User } from "@/lib/types";

interface RoleNavDrawerProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  safetyCount: number;
  queueCount: number;
  onRequestSignOut: () => void;
}

export function getUserInitials(name?: string): string {
  if (!name) return "US";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function RoleNavDrawer({
  open,
  onClose,
  user,
  safetyCount,
  queueCount,
  onRequestSignOut,
}: RoleNavDrawerProps) {
  const pathname = usePathname();
  const drawerRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const role = user?.role ?? "OPERATOR";
  const sections = ROLE_NAV_CONFIG[role];
  const initials = getUserInitials(user?.name);
  const subLabel = user?.office ?? user?.consumer_account ?? "Sector 14";

  return (
    <div className="fixed inset-0 z-50 md:hidden flex">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label="Mobile navigation"
        className="urjasathi-ops-sidebar relative w-72 max-w-[82vw] bg-light-secondary text-light-on-secondary flex flex-col justify-between p-gutter-md shadow-lg"
      >
        <div className="flex flex-col gap-gutter-lg overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-headline-md uppercase tracking-wider">
                  URJASATHI
                </span>
                <span className="font-mono text-label-sm text-light-outline">
                  Control Desk
                </span>
              </div>
            </div>
            <button
              ref={closeBtnRef}
              type="button"
              aria-label="Close navigation menu"
              onClick={onClose}
              className="w-9 h-9 rounded flex items-center justify-center hover:bg-white/10"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <nav className="flex flex-col gap-gutter-md" aria-label="Mobile menu">
            {sections.map((group) => (
              <div key={group.section} className="flex flex-col gap-1">
                <span className="px-2.5 font-label text-label-sm uppercase text-light-outline">
                  {group.section}
                </span>
                {group.items.map((item) => {
                  const Icon = item.Icon;
                  const active = isNavItemActive(pathname, item);
                  const badgeCount =
                    item.badgeType === "safety"
                      ? safetyCount
                      : item.badgeType === "queue"
                        ? queueCount
                        : undefined;

                  return (
                    <Link
                      key={item.id}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={onClose}
                      className={`flex items-center justify-between gap-gutter-sm h-10 px-2.5 rounded transition-colors duration-state-change ${
                        active
                          ? "border-l-[3px] border-l-light-primary bg-light-primary-container text-light-secondary"
                          : "text-light-on-secondary hover:bg-white/10"
                      }`}
                    >
                      <span className="flex items-center gap-gutter-md min-w-0">
                        <Icon
                          className={`w-[18px] h-[18px] shrink-0 ${
                            !active && item.badgeType === "safety"
                              ? "text-light-error"
                              : ""
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-label text-label-lg whitespace-nowrap">
                          {item.label}
                        </span>
                      </span>
                      {item.badgeType === "safety" && safetyCount > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-light-error text-light-on-error font-mono text-label-sm tabular-nums">
                          {safetyCount}
                        </span>
                      ) : badgeCount !== undefined && item.badgeType === "queue" ? (
                        <span className="font-mono text-label-sm tabular-nums">
                          {badgeCount}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="pt-gutter-md border-t border-white/10 flex flex-col gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm px-1">
            <div className="w-9 h-9 rounded bg-white/10 flex items-center justify-center font-mono text-label-sm shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="font-label text-label-lg truncate">
                  {user?.name ?? "Signed In"}
                </p>
                <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-label-sm uppercase">
                  {role}
                </span>
              </div>
              <p className="font-mono text-label-sm text-light-outline truncate">
                {subLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onRequestSignOut();
            }}
            className="w-full h-10 px-2.5 rounded flex items-center gap-gutter-md text-light-on-secondary hover:bg-white/10 font-label text-label-lg"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
