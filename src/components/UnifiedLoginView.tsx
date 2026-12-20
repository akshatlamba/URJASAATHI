"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Shield,
  UserCheck,
  Wrench,
  Zap,
} from "lucide-react";
import { USE_MOCKS } from "@/lib/api";
import { AuthError, login } from "@/lib/auth";
import { DEMO_USERS } from "@/lib/mocks/users";
import { getLandingPage, isRouteAllowed } from "@/lib/rbac";
import { useSession } from "@/lib/session-store";
import type { Role } from "@/lib/types";

const SHOW_DEMO_ACCOUNTS =
  USE_MOCKS || process.env.NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS === "true";

const ROLE_META: Record<
  Role,
  { label: string; helper: string; placeholder: string; accent: string; Icon: typeof UserCheck }
> = {
  CONSUMER: {
    label: "Consumer",
    helper: "Track outages, file complaints, and verify updates.",
    placeholder: "consumer@demo.urjasathi.in",
    accent: "bg-primary text-on-primary",
    Icon: UserCheck,
  },
  OPERATOR: {
    label: "Operator",
    helper: "Command center triage, SLA monitoring, and safety alerts.",
    placeholder: "operator@demo.urjasathi.in",
    accent: "bg-dark-charcoal text-on-primary",
    Icon: Headphones,
  },
  TECHNICIAN: {
    label: "Technician",
    helper: "Field task dispatch, GPS navigation, and proof of work.",
    placeholder: "technician@demo.urjasathi.in",
    accent: "bg-secondary text-on-secondary",
    Icon: Wrench,
  },
  ADMIN: {
    label: "Admin",
    helper: "Model calibration, audit logs, and role permissions.",
    placeholder: "admin@demo.urjasathi.in",
    accent: "bg-primary text-on-primary",
    Icon: Shield,
  },
};

const ROLE_ORDER: Role[] = ["CONSUMER", "OPERATOR", "TECHNICIAN", "ADMIN"];

function UnifiedLoginInner({ initialRole = "OPERATOR" }: { initialRole?: Role }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSessionUser = useSession((s) => s.setSessionUser);

  const [role, setRole] = useState<Role>(initialRole);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    setRole(initialRole);
  }, [initialRole]);

  useEffect(() => {
    if (searchParams.get("expired") === "1") {
      setErrorMsg("Session expired. Please sign in again.");
    } else if (searchParams.get("signed_out") === "1") {
      setInfoMsg("Signed out");
    }
  }, [searchParams]);

  const meta = ROLE_META[role];
  const RoleIcon = meta.Icon;

  const handleUseDemo = (demoRole: Role, email: string) => {
    setRole(demoRole);
    setIdentifier(email);
    setPassword("demo123");
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!identifier.trim() || !password) {
      setErrorMsg("Incorrect email or password");
      return;
    }

    setSubmitting(true);
    try {
      const session = await login(identifier.trim(), password, role);
      setSessionUser(session.user, session.expires_at);

      const nextParam = searchParams.get("next");
      const safeNext =
        nextParam &&
        nextParam.startsWith("/") &&
        !nextParam.startsWith("//") &&
        isRouteAllowed(nextParam, session.user.role)
          ? nextParam
          : getLandingPage(session.user.role);

      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      setErrorMsg(
        err instanceof AuthError ? err.message : "Incorrect email or password"
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface bg-grid-paper text-on-surface flex flex-col items-center justify-center p-gutter-md sm:p-gutter-lg">
      <div className="w-full max-w-[460px] flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>All portals</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded bg-primary text-on-primary flex items-center justify-center">
              <Zap className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="font-headline text-label-lg font-bold">URJASATHI</span>
          </div>
        </div>

        <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                {meta.label} Sign In
              </span>
              <h1 className="font-headline text-headline-lg text-on-surface">
                Welcome back
              </h1>
              <p className="font-body text-body-md text-on-surface-variant">
                {meta.helper}
              </p>
            </div>
            <span className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${meta.accent}`}>
              <RoleIcon className="w-5 h-5" aria-hidden="true" />
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Account role"
            className="grid grid-cols-4 gap-1 p-1 rounded bg-surface-container border border-outline-variant"
          >
            {ROLE_ORDER.map((r) => {
              const active = role === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setRole(r);
                    setErrorMsg(null);
                  }}
                  className={`min-h-8 px-1 rounded-sm font-label text-[12px] transition-colors ${
                    active
                      ? "bg-surface-card text-primary font-semibold border border-outline-variant"
                      : "text-on-surface-variant hover:text-on-surface"
                  }`}
                >
                  {ROLE_META[r].label}
                </button>
              );
            })}
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="rounded border border-error bg-error-container px-gutter-md py-gutter-sm flex items-center gap-2 text-on-error-container"
            >
              <AlertCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">{errorMsg}</span>
            </div>
          ) : null}

          {infoMsg ? (
            <div
              role="status"
              className="rounded border border-success bg-success-container px-gutter-md py-gutter-sm flex items-center gap-2 text-on-success-container"
            >
              <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
              <span className="font-label text-label-sm">{infoMsg}</span>
            </div>
          ) : null}

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md" noValidate>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-identifier" className="font-label text-label-sm text-on-surface">
                Email or Consumer Number
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={meta.placeholder}
                className="w-full min-h-11 px-3 py-2 rounded border border-outline-variant bg-surface-card text-on-surface font-mono text-mono-md placeholder:text-outline focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className="font-label text-label-sm text-on-surface">
                  Password
                </label>
                <Link
                  href="/account-recovery"
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full min-h-11 pl-3 pr-11 py-2 rounded border border-outline-variant bg-surface-card text-on-surface font-mono text-mono-md placeholder:text-outline focus:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-11 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-90 disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : null}
              <span>{submitting ? "Signing in..." : `Sign in as ${meta.label}`}</span>
            </button>
          </form>

          {SHOW_DEMO_ACCOUNTS ? (
            <div className="flex flex-col gap-2 pt-2 border-t border-outline-variant">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
                  Demo Accounts
                </span>
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
                  password: demo123
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {DEMO_USERS.map((demo) => (
                  <div
                    key={demo.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded border border-outline-variant bg-surface"
                  >
                    <div className="min-w-0">
                      <span className="font-label text-label-sm text-on-surface block truncate">
                        {ROLE_META[demo.role].label} • {demo.name}
                      </span>
                      <span className="font-mono text-[11px] text-on-surface-variant block truncate">
                        {demo.email}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUseDemo(demo.role, demo.email)}
                      className="min-h-8 px-3 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-primary hover:text-on-primary hover:border-primary font-label text-label-sm shrink-0"
                    >
                      Use
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}

export function UnifiedLoginView({ initialRole }: { initialRole?: Role }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono text-label-sm text-on-surface-variant">
          Loading sign-in desk...
        </div>
      }
    >
      <UnifiedLoginInner initialRole={initialRole} />
    </Suspense>
  );
}
