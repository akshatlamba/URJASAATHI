"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ShieldAlert } from "lucide-react";
import { getLandingPage } from "@/lib/rbac";
import { useSession } from "@/lib/session-store";

export default function UnauthorizedPage() {
  const user = useSession((s) => s.user);
  const hydrate = useSession((s) => s.hydrate);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const targetHref = user ? getLandingPage(user.role) : "/login";

  return (
    <main className="min-h-screen flex items-center justify-center p-gutter-xl">
      <section className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md text-center items-center">
        <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center">
          <ShieldAlert className="w-6 h-6" aria-hidden="true" />
        </div>
        <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
          ACCESS RESTRICTED
        </span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          You do not have access to that page
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          {user
            ? `Signed in as ${user.name} (${user.role}). Return to your authorized workspace.`
            : "Please sign in with an authorized account."}
        </p>
        <Link
          href={targetHref}
          className="inline-flex items-center justify-center min-h-10 px-gutter-lg py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-95"
        >
          {user ? "Go to my workspace" : "Go to Sign In"}
        </Link>
      </section>
    </main>
  );
}
