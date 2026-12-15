"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/lib/session-store";
import { useGrievanceStore } from "@/lib/store";
import { ConsumerHeader, type ConsumerLang } from "./ConsumerHeader";
import { RoleSidebar } from "./RoleSidebar";
import { SignOutConfirmModal } from "./SignOutConfirm";

interface ConsumerShellProps {
  lang: ConsumerLang;
  onLangChange: (lang: ConsumerLang) => void;
  children: React.ReactNode;
}

export function ConsumerShell({
  lang,
  onLangChange,
  children,
}: ConsumerShellProps) {
  const user = useSession((s) => s.user);
  const hydrate = useSession((s) => s.hydrate);
  const complaints = useGrievanceStore((s) => s.complaints);
  const [signOutOpen, setSignOutOpen] = useState(false);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const safetyCount = complaints.filter(
    (c) => c.safety_flag && c.status !== "RESOLVED"
  ).length;
  const openQueueCount = complaints.filter((c) => c.status !== "RESOLVED").length;

  return (
    <div className="min-h-screen flex">
      <RoleSidebar
        role={user?.role ?? "CONSUMER"}
        user={user}
        safetyCount={safetyCount}
        openQueueCount={openQueueCount}
        onRequestSignOut={() => setSignOutOpen(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="min-h-screen flex flex-col max-w-md mx-auto w-full">
          <ConsumerHeader lang={lang} onLangChange={onLangChange} />
          {children}
        </div>
      </div>

      <SignOutConfirmModal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
      />
    </div>
  );
}
