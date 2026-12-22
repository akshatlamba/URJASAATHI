"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  User as UserIcon,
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

type Lang = "en" | "hi";

const ROLE_META: Record<
  Role,
  {
    label: string;
    labelHi: string;
    mobileLabel: string;
    helper: string;
    helperHi: string;
    placeholder: string;
  }
> = {
  CONSUMER: {
    label: "Consumer",
    labelHi: "उपभोक्ता",
    mobileLabel: "Consumer",
    helper: "Track outages, file complaints, and verify updates.",
    helperHi: "शिकायत दर्ज करें, स्थिति देखें और अलर्ट पाएं।",
    placeholder: "consumer@demo.urjasathi.in",
  },
  OPERATOR: {
    label: "Operator",
    labelHi: "ऑपरेटर",
    mobileLabel: "Operator",
    helper: "Command center triage, SLA monitoring, and safety alerts.",
    helperHi: "शिकायत समीक्षा, SLA निगरानी और सुरक्षा अलर्ट।",
    placeholder: "operator@demo.urjasathi.in",
  },
  TECHNICIAN: {
    label: "Technician",
    labelHi: "तकनीशियन",
    mobileLabel: "Tech",
    helper: "Field task dispatch, GPS navigation, and proof of work.",
    helperHi: "फ़ील्ड कार्य, नेविगेशन और कार्य प्रमाण अपलोड।",
    placeholder: "technician@demo.urjasathi.in",
  },
  ADMIN: {
    label: "Admin",
    labelHi: "एडमिन",
    mobileLabel: "Admin",
    helper: "Model calibration, audit logs, and role permissions.",
    helperHi: "मॉडल, ऑडिट लॉग और उपयोगकर्ता अनुमतियाँ।",
    placeholder: "admin@demo.urjasathi.in",
  },
};

const ROLE_ORDER: Role[] = ["CONSUMER", "OPERATOR", "TECHNICIAN", "ADMIN"];

function UnifiedLoginInner({ initialRole = "CONSUMER" }: { initialRole?: Role }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSessionUser = useSession((s) => s.setSessionUser);

  const [lang, setLang] = useState<Lang>("en");
  const [role, setRole] = useState<Role>(initialRole);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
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

  useEffect(() => {
    if (!infoMsg) return;
    const t = window.setTimeout(() => setInfoMsg(null), 3500);
    return () => window.clearTimeout(t);
  }, [infoMsg]);

  const meta = ROLE_META[role];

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
    <div className="urjasathi-login-bg relative min-h-screen w-full overflow-x-hidden flex flex-col justify-between text-on-primary">
      {/* Desktop & Mobile Warm-Lamp Brick Wall Background */}
      <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
        {/* Desktop wallpaper */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/login-wall-desktop.png"
          alt=""
          className="hidden sm:block w-full h-full object-cover object-top"
        />
        {/* Mobile wallpaper */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/login-wall-mobile.png"
          alt=""
          className="block sm:hidden w-full h-full object-cover object-top"
        />
        {/* Warm tungsten downward lamp cone overlay */}
        <div className="urjasathi-login-lamp-cone absolute inset-0" />
      </div>

      {/* Floating Minimal Top Bar */}
      <header className="relative z-10 w-full px-4 sm:px-6 pt-4 sm:pt-5 flex items-center justify-between gap-3">
        <Link
          href="/"
          className="urjasathi-glass-pill inline-flex items-center gap-1.5 min-h-9 px-3.5 rounded-full text-on-primary font-label text-label-sm hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">{lang === "hi" ? "सभी पोर्टल" : "All portals"}</span>
          <span className="sm:hidden">{lang === "hi" ? "पोर्टल" : "Portals"}</span>
        </Link>

        <div
          role="group"
          aria-label="Language toggle"
          className="urjasathi-glass-pill inline-flex items-center p-0.5 rounded-full"
        >
          <button
            type="button"
            aria-pressed={lang === "en"}
            onClick={() => setLang("en")}
            className={`px-2.5 py-1 rounded-full font-label text-[11px] font-semibold transition-colors ${
              lang === "en"
                ? "bg-surface-card text-primary"
                : "text-on-primary/80 hover:text-on-primary"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            aria-pressed={lang === "hi"}
            onClick={() => setLang("hi")}
            className={`px-2.5 py-1 rounded-full font-label text-[11px] font-semibold transition-colors ${
              lang === "hi"
                ? "bg-surface-card text-primary"
                : "text-on-primary/80 hover:text-on-primary"
            }`}
          >
            हिं
          </button>
        </div>
      </header>

      {/* Main Centered Frosted Glass Login Card positioned cleanly BELOW Overhead Lamp */}
      <main className="relative z-10 flex-1 w-full flex flex-col items-center justify-start sm:justify-center px-4 pt-[170px] sm:pt-36 pb-8">
        <section
          aria-label="URJASATHI sign in"
          className="urjasathi-glass-card relative w-full max-w-[358px] sm:max-w-[440px] rounded-[20px] p-5 sm:p-7 overflow-hidden flex flex-col gap-4 sm:gap-5"
        >
          {/* Warm lamp reflection sweeping into top 35% of glass */}
          <div
            aria-hidden="true"
            className="urjasathi-glass-top-beam absolute inset-x-0 top-0 h-36 pointer-events-none"
          />

          {/* Brand Wordmark */}
          <div className="relative z-10 flex flex-col items-center text-center gap-1.5">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded bg-primary text-on-primary flex items-center justify-center shadow-sm">
                <Zap className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
              </span>
              <h1 className="font-headline text-[22px] sm:text-[24px] font-bold tracking-wide text-on-primary leading-none">
                URJASATHI
              </h1>
            </div>
            <p className="font-body text-[12px] sm:text-[13px] text-on-primary/85">
              {lang === "hi"
                ? "आपका बुद्धिमान बिजली शिकायत साथी"
                : "Your Intelligent Electricity Grievance Companion"}
            </p>
          </div>

          {/* 4-Role Glass Segmented Pill Tabs */}
          <div
            role="tablist"
            aria-label="Account role"
            className="urjasathi-glass-tab-track relative z-10 grid grid-cols-4 gap-0.5 p-1 rounded-full"
          >
            {ROLE_ORDER.map((r) => {
              const active = role === r;
              const tabText =
                lang === "hi" ? ROLE_META[r].labelHi : ROLE_META[r].label;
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
                  className={`min-h-8 px-1 rounded-full font-label text-[11px] sm:text-[12px] whitespace-nowrap transition-colors ${
                    active
                      ? "bg-surface-card text-primary font-semibold shadow-sm"
                      : "text-on-primary/85 hover:text-on-primary font-medium"
                  }`}
                >
                  {tabText}
                </button>
              );
            })}
          </div>

          {/* Error Alert (only shown on real auth errors) */}
          {errorMsg ? (
            <div
              role="alert"
              className="relative z-10 rounded-xl border border-error bg-error-container px-3.5 py-2.5 flex items-center gap-2 text-on-error-container"
            >
              <AlertCircle className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
              <span className="font-label text-[12px]">{errorMsg}</span>
            </div>
          ) : null}

          {/* Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="relative z-10 flex flex-col gap-3.5"
            noValidate
          >
            <div className="relative">
              <label htmlFor="login-identifier" className="sr-only">
                Email or Consumer Number
              </label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={
                  lang === "hi"
                    ? "ईमेल या उपभोक्ता संख्या"
                    : "Email or Consumer Number"
                }
                className="urjasathi-glass-input w-full h-11 sm:h-12 pl-4 pr-11 rounded-full font-body text-[13px] sm:text-[14px]"
              />
              <UserIcon
                className="w-4 h-4 text-on-primary/85 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>

            <div className="relative">
              <label htmlFor="login-password" className="sr-only">
                Password
              </label>
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={lang === "hi" ? "पासवर्ड" : "Password"}
                className="urjasathi-glass-input w-full h-11 sm:h-12 pl-4 pr-11 rounded-full font-body text-[13px] sm:text-[14px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-on-primary/85 hover:text-on-primary"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="flex items-center justify-between px-1 text-[12px]">
              <label className="inline-flex items-center gap-2 cursor-pointer text-on-primary/90">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded-sm border-on-primary/50 bg-transparent text-primary focus:ring-primary"
                />
                <span>{lang === "hi" ? "याद रखें" : "Remember me"}</span>
              </label>
              <Link
                href="/account-recovery"
                className="underline text-on-primary/90 hover:text-on-primary"
              >
                {lang === "hi" ? "पासवर्ड भूल गए?" : "Forgot password?"}
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 sm:h-12 rounded-full bg-surface-card text-primary font-label text-[14px] sm:text-[15px] font-semibold shadow-md hover:opacity-95 active:scale-[0.99] disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-all"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : null}
              <span>
                {submitting
                  ? lang === "hi"
                    ? "साइन इन हो रहा है..."
                    : "Signing in..."
                  : lang === "hi"
                    ? `${meta.labelHi} के रूप में साइन इन करें`
                    : `Sign in as ${meta.label}`}
              </span>
            </button>
          </form>

          {/* Demo Accounts (expanded on Desktop sm+, collapsible pill on Mobile) */}
          {SHOW_DEMO_ACCOUNTS ? (
            <div className="relative z-10 pt-2 border-t border-on-primary/15 flex flex-col gap-2">
              {/* Mobile toggle */}
              <button
                type="button"
                aria-expanded={demoOpen}
                onClick={() => setDemoOpen((v) => !v)}
                className="sm:hidden urjasathi-glass-demo-row w-full h-10 px-4 rounded-full inline-flex items-center justify-center gap-1.5 font-label text-[12px] text-on-primary/90"
              >
                <span>
                  {demoOpen ? "Hide demo accounts" : "Show demo accounts"}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${
                    demoOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>

              {/* Desktop label */}
              <div className="hidden sm:flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-label text-[12px] font-medium text-on-primary">
                    Demo accounts
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-on-primary/15 font-mono text-[10px] uppercase tracking-wider text-on-primary">
                    DEMO ONLY
                  </span>
                </div>
                <span className="font-mono text-[10px] text-on-primary/75">
                  pass: demo123
                </span>
              </div>

              <div
                className={`${
                  demoOpen ? "flex" : "hidden"
                } sm:flex flex-col gap-1.5`}
              >
                {DEMO_USERS.map((demo) => (
                  <div
                    key={demo.id}
                    className="urjasathi-glass-demo-row flex items-center justify-between gap-2 px-3 py-1.5 rounded-full"
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-label text-[11px] font-semibold text-on-primary w-[66px] shrink-0">
                        {ROLE_META[demo.role].mobileLabel}
                      </span>
                      <span className="font-mono text-[10px] sm:text-[11px] text-on-primary/80 truncate">
                        {demo.email}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUseDemo(demo.role, demo.email)}
                      className="min-h-6 px-2.5 rounded-full bg-on-primary/20 hover:bg-surface-card hover:text-primary text-on-primary font-label text-[11px] font-semibold shrink-0 transition-colors"
                    >
                      Use
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full px-4 pb-5 pt-2 text-center">
        <p className="font-mono text-[10px] sm:text-[11px] text-on-primary/70 tracking-wide">
          URJASATHI · Unified Power Operations · Illustrative prototype
        </p>
      </footer>

      {/* Subtle Floating Signed-Out Toast (never pushes the card over the lamp) */}
      {infoMsg ? (
        <div
          role="status"
          className="urjasathi-glass-pill fixed bottom-5 right-5 z-40 px-4 py-2 rounded-full inline-flex items-center gap-2 text-on-primary shadow-lg"
        >
          <CheckCircle2 className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
          <span className="font-label text-[12px] font-medium">{infoMsg}</span>
        </div>
      ) : null}
    </div>
  );
}

export function UnifiedLoginView({ initialRole }: { initialRole?: Role }) {
  return (
    <Suspense
      fallback={
        <div className="urjasathi-login-bg min-h-screen flex items-center justify-center font-mono text-label-sm text-on-primary/80">
          Loading sign-in desk...
        </div>
      }
    >
      <UnifiedLoginInner initialRole={initialRole} />
    </Suspense>
  );
}
