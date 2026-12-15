"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { useSession } from "@/lib/session-store";

interface SignOutConfirmModalProps {
  open: boolean;
  onClose: () => void;
}

export function SignOutConfirmModal({
  open,
  onClose,
}: SignOutConfirmModalProps) {
  const router = useRouter();
  const signOut = useSession((s) => s.signOut);
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await signOut();
      onClose();
      router.replace("/login?signed_out=1");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-gutter-lg">
      <div
        className="fixed inset-0 bg-light-secondary/50"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="signout-dialog-title"
        className="relative w-full max-w-xs bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md shadow-lg"
      >
        <div className="flex items-center gap-gutter-sm">
          <div className="w-8 h-8 rounded bg-light-surface-container-low text-light-on-surface flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4" aria-hidden="true" />
          </div>
          <h2
            id="signout-dialog-title"
            className="font-headline text-headline-md text-light-on-surface"
          >
            Sign out of URJASATHI?
          </h2>
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Your current session will end and you will return to the sign-in screen.
        </p>
        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-xs">
          <button
            ref={cancelRef}
            type="button"
            disabled={busy}
            onClick={onClose}
            className="min-h-9 px-gutter-md py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleConfirm()}
            className="min-h-9 px-gutter-md py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm hover:opacity-95 disabled:opacity-60"
          >
            {busy ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );
}
