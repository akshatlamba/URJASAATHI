"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, Mail } from "lucide-react";

export default function AccountRecoveryPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-surface bg-grid-paper text-on-surface flex items-center justify-center p-gutter-md">
      <div className="w-full max-w-md rounded-md border border-outline-variant bg-surface-card p-gutter-xl flex flex-col gap-gutter-lg">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface self-start"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>

        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">
              Account Recovery
            </span>
            <h1 className="font-headline text-headline-lg text-on-surface mt-1">
              Reset your access
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-1">
              Enter your registered email or consumer number to request reset instructions.
            </p>
          </div>
          <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </span>
        </div>

        {sent ? (
          <div
            role="status"
            className="rounded border border-success bg-success-container p-gutter-md flex items-start gap-2.5 text-on-success-container"
          >
            <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-body-sm">
              <p className="font-semibold">Demo recovery request recorded</p>
              <p className="mt-0.5">
                In local demo mode, use password <span className="font-mono font-semibold">demo123</span> for any seeded account.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="recovery-id" className="font-label text-label-sm text-on-surface">
                Email or Consumer Number
              </label>
              <div className="relative">
                <Mail
                  className="w-4 h-4 text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  id="recovery-id"
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="consumer@demo.urjasathi.in"
                  className="w-full min-h-11 pl-9 pr-3 rounded border border-outline-variant bg-surface-card text-on-surface font-mono text-mono-md focus:border-primary"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full min-h-11 rounded bg-primary text-on-primary font-label text-label-lg font-semibold hover:opacity-90"
            >
              Send recovery link
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
