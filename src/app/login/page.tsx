"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Zap,
} from "lucide-react";
import { USE_MOCKS } from "@/lib/api";
import { AuthError, login } from "@/lib/auth";
import { DEMO_USERS } from "@/lib/mocks/users";
import { getLandingPage, isRouteAllowed } from "@/lib/rbac";
import { useSession } from "@/lib/session-store";
import type { Role } from "@/lib/types";

type Lang = "en" | "hi";

const LOGIN_COPY = {
  en: {
    brandSubtitle: "Your intelligent electricity grievance companion",
    eyebrow: "SIGN IN",
    welcome: "Welcome back",
    identifierLabel: "Email or consumer number",
    passwordLabel: "Password",
    passwordPlaceholder: "Enter password",
    forgot: "Forgot password?",
    signIn: "Sign in",
    signingIn: "Signing in...",
    demoAccounts: "Demo accounts",
    demoOnly: "DEMO ONLY",
    showDemos: "Show demo credentials",
    useBtn: "Use",
    footerNote: "Illustrative prototype. No real data.",
    roles: {
      CONSUMER: { label: "Consumer", helper: "Track and file complaints" },
      OPERATOR: { label: "Operator", helper: "Review and resolve complaints" },
      ADMIN: { label: "Admin", helper: "Models, audit and system settings" },
    },
    missingFieldsError: "Incorrect email or password",
    expiredMsg: "Session expired. Please sign in again.",
    signedOutMsg: "Signed out",
    forgotDemoMsg:
      "Demo mode: use any \"Use\" button below to autofill credentials.",
    forgotRealMsg:
      "Contact your URJASATHI sub-division administrator to reset your password.",
  },
  hi: {
    brandSubtitle: "आपका बुद्धिमान बिजली शिकायत साथी",
    eyebrow: "साइन इन",
    welcome: "वापसी पर स्वागत है",
    identifierLabel: "ईमेल या उपभोक्ता संख्या",
    passwordLabel: "पासवर्ड",
    passwordPlaceholder: "पासवर्ड दर्ज करें",
    forgot: "पासवर्ड भूल गए?",
    signIn: "साइन इन करें",
    signingIn: "साइन इन हो रहा है...",
    demoAccounts: "डेमो खाते",
    demoOnly: "केवल डेमो",
    showDemos: "डेमो विवरण दिखाएं",
    useBtn: "चुनें",
    footerNote: "उदाहरण प्रोटोटाइप। वास्तविक डेटा नहीं।",
    roles: {
      CONSUMER: {
        label: "उपभोक्ता",
        helper: "शिकायत दर्ज करें और स्थिति देखें",
      },
      OPERATOR: {
        label: "ऑपरेटर",
        helper: "शिकायतों की समीक्षा और समाधान करें",
      },
      ADMIN: {
        label: "एडमिन",
        helper: "मॉडल, ऑडिट और सिस्टम सेटिंग्स",
      },
    },
    missingFieldsError: "गलत ईमेल या पासवर्ड",
    expiredMsg: "सत्र समाप्त हो गया है। कृपया पुनः साइन इन करें।",
    signedOutMsg: "साइन आउट हो गया",
    forgotDemoMsg:
      "डेमो मोड: विवरण भरने के लिए नीचे किसी भी \"चुनें\" बटन का उपयोग करें।",
    forgotRealMsg:
      "पासवर्ड रीसेट करने के लिए अपने उप-केंद्र प्रशासक से संपर्क करें।",
  },
} as const;

const ROLE_ORDER: Role[] = ["CONSUMER", "OPERATOR", "ADMIN"];

function LoginPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSessionUser = useSession((s) => s.setSessionUser);

  const [lang, setLang] = useState<Lang>("en");
  const [role, setRole] = useState<Role>("OPERATOR");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [mobileDemosOpen, setMobileDemosOpen] = useState(false);

  const tabRefs = useRef<Record<Role, HTMLButtonElement | null>>({
    CONSUMER: null,
    OPERATOR: null,
    ADMIN: null,
  });

  const t = LOGIN_COPY[lang];

  useEffect(() => {
    if (searchParams.get("expired") === "1") {
      setErrorMsg(LOGIN_COPY.en.expiredMsg);
    } else if (searchParams.get("signed_out") === "1") {
      setInfoMsg(LOGIN_COPY.en.signedOutMsg);
    }
  }, [searchParams]);

  const selectRole = (nextRole: Role) => {
    setRole(nextRole);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") {
      nextIdx = (index + 1) % ROLE_ORDER.length;
    } else if (e.key === "ArrowLeft") {
      nextIdx = (index - 1 + ROLE_ORDER.length) % ROLE_ORDER.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = ROLE_ORDER.length - 1;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const targetRole = ROLE_ORDER[nextIdx];
      selectRole(targetRole);
      tabRefs.current[targetRole]?.focus();
    }
  };

  const handleUseDemo = (demoRole: Role, email: string) => {
    selectRole(demoRole);
    setIdentifier(email);
    setPassword("demo123");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!identifier.trim() || !password) {
      setErrorMsg(t.missingFieldsError);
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
        err instanceof AuthError
          ? err.message
          : "Incorrect email or password"
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* LEFT (45% on desktop, compact header band on mobile): Solid Ink Navy Panel */}
      <aside
        aria-label="URJASATHI brand and feeder status"
        className="lg:w-[45%] shrink-0 bg-light-secondary text-light-on-secondary px-gutter-lg py-gutter-md lg:p-section flex flex-col justify-between gap-gutter-lg border-b lg:border-b-0 lg:border-r border-light-secondary"
      >
        {/* Top Brand Row */}
        <div className="flex items-center justify-between lg:block">
          <div className="flex items-center gap-gutter-md">
            <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Zap className="w-[18px] h-[18px]" strokeWidth={1.6} aria-hidden="true" />
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md lg:text-headline-lg tracking-wider uppercase text-light-on-secondary">
                URJASATHI
              </span>
              <span className="hidden lg:block font-body text-body-sm text-light-outline">
                {t.brandSubtitle}
              </span>
            </div>
          </div>

          {/* Mobile-only compact feeder status */}
          <div className="flex lg:hidden items-center gap-1.5 px-gutter-sm py-1 rounded border border-white/15 shrink-0 whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-full bg-light-success shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-label-sm text-light-on-secondary tabular-nums whitespace-nowrap">
              11 kV Rai · NORMAL
            </span>
          </div>
        </div>

        {/* Middle (Desktop only): Thin Amber Hairline Transmission Pole & Feeder Diagram */}
        <div className="hidden lg:flex flex-col items-center justify-center py-gutter-xl">
          <svg
            viewBox="0 0 380 260"
            className="w-full max-w-[360px]"
            fill="none"
            role="img"
            aria-label="Schematic line diagram of a transmission pole and 11 kV feeder lines"
          >
            {/* Technical reference grid */}
            <line
              x1="20"
              y1="220"
              x2="360"
              y2="220"
              stroke="currentColor"
              strokeWidth="1"
              className="text-light-on-secondary/15"
            />
            <line
              x1="20"
              y1="74"
              x2="360"
              y2="74"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeDasharray="3 4"
              className="text-light-on-secondary/15"
            />
            <line
              x1="20"
              y1="118"
              x2="360"
              y2="118"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeDasharray="3 4"
              className="text-light-on-secondary/15"
            />

            {/* Catenary feeder lines in amber hairlines */}
            <path
              d="M16 82 Q100 108 190 74 Q280 108 364 82"
              stroke="currentColor"
              strokeWidth="1.25"
              className="text-light-primary"
            />
            <path
              d="M16 126 Q100 152 190 118 Q280 152 364 126"
              stroke="currentColor"
              strokeWidth="1.25"
              className="text-light-primary"
            />
            <path
              d="M16 54 Q105 70 190 36 Q275 70 364 54"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.7"
              className="text-light-primary"
            />

            {/* Central lattice pole structure */}
            <line
              x1="190"
              y1="32"
              x2="190"
              y2="220"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-light-primary"
            />
            <line
              x1="172"
              y1="220"
              x2="184"
              y2="56"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.8"
              className="text-light-primary"
            />
            <line
              x1="208"
              y1="220"
              x2="196"
              y2="56"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.8"
              className="text-light-primary"
            />

            {/* Cross-bracing */}
            <line
              x1="175"
              y1="195"
              x2="203"
              y2="165"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.6"
              className="text-light-primary"
            />
            <line
              x1="205"
              y1="195"
              x2="177"
              y2="165"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.6"
              className="text-light-primary"
            />
            <line
              x1="178"
              y1="165"
              x2="200"
              y2="135"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.6"
              className="text-light-primary"
            />
            <line
              x1="202"
              y1="165"
              x2="180"
              y2="135"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.6"
              className="text-light-primary"
            />

            {/* Upper & Lower Cross-arms */}
            <line
              x1="128"
              y1="74"
              x2="252"
              y2="74"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-light-primary"
            />
            <line
              x1="142"
              y1="118"
              x2="238"
              y2="118"
              stroke="currentColor"
              strokeWidth="1.5"
              className="text-light-primary"
            />

            {/* Insulator pins */}
            <circle
              cx="128"
              cy="74"
              r="3"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.25"
              className="text-light-primary fill-light-secondary"
            />
            <circle
              cx="252"
              cy="74"
              r="3"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.25"
              className="text-light-primary fill-light-secondary"
            />
            <circle
              cx="142"
              cy="118"
              r="3"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.25"
              className="text-light-primary fill-light-secondary"
            />
            <circle
              cx="238"
              cy="118"
              r="3"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.25"
              className="text-light-primary fill-light-secondary"
            />
            <circle
              cx="190"
              cy="36"
              r="3"
              fill="currentColor"
              className="text-light-primary"
            />

            {/* Schematic annotations */}
            <text
              x="26"
              y="26"
              fill="currentColor"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="0.8"
              className="text-light-outline"
            >
              FEEDER SCHEMATIC // 11 KV
            </text>
            <text
              x="26"
              y="240"
              fill="currentColor"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              letterSpacing="0.8"
              className="text-light-outline"
            >
              SECTOR 14 SUB-DIVISION
            </text>
          </svg>
        </div>

        {/* Bottom (Desktop only): Mono Feeder Status Strip */}
        <div className="hidden lg:flex items-center justify-between gap-gutter-md pt-gutter-lg border-t border-white/10">
          <div className="flex items-center gap-gutter-sm">
            <span
              className="w-2 h-2 rounded-full bg-light-success shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-label-sm uppercase text-light-on-secondary tabular-nums">
              11 kV Rai Feeder · NORMAL
            </span>
          </div>
          {USE_MOCKS ? (
            <span className="font-mono text-label-sm uppercase text-light-outline">
              Illustrative data
            </span>
          ) : null}
        </div>
      </aside>

      {/* RIGHT (55% on desktop): Warm Paper Background + Centered Form Card */}
      <main className="flex-1 lg:w-[55%] flex flex-col justify-between p-gutter-lg sm:p-gutter-xl lg:p-section">
        {/* Top Bar: Language Toggle English / हिन्दी */}
        <div className="flex items-center justify-end">
          <div
            role="group"
            aria-label="Language toggle"
            className="inline-flex items-center rounded border border-light-outline-variant bg-light-surface-container-lowest p-0.5"
          >
            <button
              type="button"
              aria-pressed={lang === "en"}
              onClick={() => setLang("en")}
              className={`min-h-8 px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change ${
                lang === "en"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              English
            </button>
            <button
              type="button"
              aria-pressed={lang === "hi"}
              onClick={() => setLang("hi")}
              className={`min-h-8 px-gutter-md py-1 rounded-sm font-label text-label-sm transition-colors duration-state-change ${
                lang === "hi"
                  ? "bg-light-secondary text-light-on-secondary"
                  : "text-light-on-surface-variant hover:text-light-on-surface"
              }`}
            >
              हिन्दी
            </button>
          </div>
        </div>

        {/* Centered Form Card */}
        <div className="w-full max-w-[420px] mx-auto my-gutter-xl flex flex-col gap-gutter-lg">
          <section
            aria-label="Sign in form"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-lg"
          >
            {/* Header */}
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                {t.eyebrow}
              </span>
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                {t.welcome}
              </h1>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {t.roles[role].helper}
              </p>
            </div>

            {/* 3-Segment Role Selector: Consumer | Operator | Admin */}
            <div
              role="tablist"
              aria-label="Account role"
              className="grid grid-cols-3 border-b border-light-outline-variant"
            >
              {ROLE_ORDER.map((r, idx) => {
                const active = role === r;
                return (
                  <button
                    key={r}
                    ref={(el) => {
                      tabRefs.current[r] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`role-tab-${r.toLowerCase()}`}
                    aria-selected={active}
                    tabIndex={active ? 0 : -1}
                    onClick={() => selectRole(r)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`min-h-10 pb-2 border-b-2 font-label text-label-lg transition-colors duration-state-change ${
                      active
                        ? "border-light-primary text-light-on-surface"
                        : "border-transparent text-light-on-surface-variant hover:text-light-on-surface"
                    }`}
                  >
                    {t.roles[r].label}
                  </button>
                );
              })}
            </div>

            {/* Error Alert Banner */}
            {errorMsg ? (
              <div
                role="alert"
                className="rounded bg-light-error-container border border-light-error px-gutter-md py-gutter-sm flex items-center gap-gutter-sm text-light-on-error-container"
              >
                <AlertCircle
                  className="w-4 h-4 text-light-error shrink-0"
                  aria-hidden="true"
                />
                <span className="font-label text-label-sm">{errorMsg}</span>
              </div>
            ) : null}

            {/* Info / Signed Out Banner */}
            {infoMsg ? (
              <div
                role="status"
                className="rounded bg-light-success-container border border-light-success px-gutter-md py-gutter-sm flex items-center gap-gutter-sm text-light-on-success-container"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-label-sm">{infoMsg}</span>
              </div>
            ) : null}

            {/* Form Inputs */}
            <form
              onSubmit={(e) => void handleSubmit(e)}
              className="flex flex-col gap-gutter-md"
              noValidate
            >
              <div className="flex flex-col gap-gutter-xs">
                <label
                  htmlFor="login-identifier"
                  className="font-label text-label-sm uppercase text-light-on-surface-variant"
                >
                  {t.identifierLabel}
                </label>
                <input
                  id="login-identifier"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="operator@demo.urjasathi.in"
                  className="w-full min-h-11 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md placeholder:text-light-outline focus:border-light-secondary focus:ring-light-primary"
                />
              </div>

              <div className="flex flex-col gap-gutter-xs">
                <div className="flex items-center justify-between gap-gutter-sm">
                  <label
                    htmlFor="login-password"
                    className="font-label text-label-sm uppercase text-light-on-surface-variant"
                  >
                    {t.passwordLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setInfoMsg(USE_MOCKS ? t.forgotDemoMsg : t.forgotRealMsg);
                    }}
                    className="font-label text-label-sm text-light-on-surface-variant hover:text-light-on-surface underline"
                  >
                    {t.forgot}
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.passwordPlaceholder}
                    className="w-full min-h-11 pl-gutter-md pr-11 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md placeholder:text-light-outline focus:border-light-secondary focus:ring-light-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface"
                  >
                    {showPassword ? (
                      <EyeOff className="w-[17px] h-[17px]" aria-hidden="true" />
                    ) : (
                      <Eye className="w-[17px] h-[17px]" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Primary Sign In Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-11 px-gutter-lg py-2.5 rounded bg-light-secondary text-light-on-secondary hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-light-primary focus:ring-offset-2 inline-flex items-center justify-center gap-gutter-sm transition-colors duration-state-change disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2
                    className="w-4 h-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : null}
                <span className="font-label text-label-lg">
                  {submitting ? t.signingIn : t.signIn}
                </span>
              </button>
            </form>

            {/* Demo Accounts (only when NEXT_PUBLIC_USE_MOCKS=true) */}
            {USE_MOCKS ? (
              <>
                <div className="flex items-center gap-gutter-sm pt-gutter-xs">
                  <span className="flex-1 h-px bg-light-outline-variant" />
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    {t.demoAccounts}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-light-primary-container text-light-on-primary-container border border-light-primary font-mono text-label-sm uppercase">
                    {t.demoOnly}
                  </span>
                  <span className="flex-1 h-px bg-light-outline-variant" />
                </div>

                {/* Mobile collapsible toggle */}
                <div className="lg:hidden flex flex-col gap-gutter-sm">
                  <button
                    type="button"
                    aria-expanded={mobileDemosOpen}
                    onClick={() => setMobileDemosOpen((v) => !v)}
                    className="w-full min-h-10 px-gutter-md py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-on-surface flex items-center justify-between"
                  >
                    <span className="font-label text-label-sm uppercase">
                      {t.showDemos}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-state-change ${
                        mobileDemosOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                <div
                  className={`${
                    mobileDemosOpen ? "flex" : "hidden"
                  } lg:flex flex-col gap-gutter-xs`}
                >
                  {DEMO_USERS.map((demo) => (
                    <div
                      key={demo.id}
                      className="flex items-center justify-between gap-gutter-sm px-gutter-sm py-2 rounded border border-light-outline-variant bg-light-surface"
                    >
                      <div className="min-w-0 flex flex-col">
                        <span className="font-label text-label-sm text-light-on-surface">
                          {t.roles[demo.role].label}{" "}
                          <span className="text-light-on-surface-variant font-normal">
                            • {demo.name}
                          </span>
                        </span>
                        <span className="font-mono text-label-sm text-light-on-surface-variant truncate tabular-nums">
                          {demo.email}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUseDemo(demo.role, demo.email)}
                        className="min-h-8 px-gutter-md py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-primary hover:text-light-on-primary hover:border-light-primary font-label text-label-sm transition-colors duration-state-change shrink-0"
                      >
                        {t.useBtn}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </section>
        </div>

        {/* Footer */}
        <footer className="text-center">
          {USE_MOCKS ? (
            <p className="font-mono text-label-sm text-light-on-surface-variant">
              {t.footerNote}
            </p>
          ) : null}
        </footer>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center font-mono text-label-sm text-light-on-surface-variant">
          Loading sign-in desk...
        </div>
      }
    >
      <LoginPageInner />
    </Suspense>
  );
}
