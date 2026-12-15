"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldAlert, X } from "lucide-react";

export function AuthToast() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const denied = searchParams.get("denied");
    if (denied === "1") {
      setMessage("You do not have access to that page");
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete("denied");
      const qs = nextParams.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }
  }, [searchParams, pathname, router]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 6000);
    return () => clearTimeout(t);
  }, [message]);

  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-4 right-4 z-50 max-w-sm bg-light-error text-light-on-error border border-light-on-error-container rounded px-gutter-lg py-gutter-md flex items-center gap-gutter-md shadow-lg"
    >
      <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="font-label text-label-sm flex-1">{message}</span>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => setMessage(null)}
        className="hover:opacity-80"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
