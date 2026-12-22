"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, FilePlus2 } from "lucide-react";
import { type ConsumerLang } from "@/components/ConsumerHeader";
import { ConsumerShell } from "@/components/ConsumerShell";
import { PriorityBadge, StatusBadge } from "@/components/PriorityBadge";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/StateViews";
import { listComplaints } from "@/lib/api";
import { CATEGORY_LABELS, formatIstTimestamp } from "@/lib/sorting";
import { useSession } from "@/lib/session-store";
import { useGrievanceStore } from "@/lib/store";
import type { Complaint } from "@/lib/types";

const MY_COPY = {
  en: {
    eyebrow: "Consumer Account",
    title: "My Complaints",
    fileNew: "File new complaint",
    trackBtn: "Track status",
    eta: "Estimated resolution",
    emptyTitle: "No complaints on this account yet",
    emptyDesc: "Submit a grievance and track its resolution progress here.",
  },
  hi: {
    eyebrow: "उपभोक्ता खाता",
    title: "मेरी शिकायतें",
    fileNew: "नई शिकायत दर्ज करें",
    trackBtn: "स्थिति देखें",
    eta: "अनुमानित समाधान",
    emptyTitle: "इस खाते पर अभी कोई शिकायत नहीं है",
    emptyDesc: "शिकायत दर्ज करें और यहाँ उसकी प्रगति देखें।",
  },
} as const;

export default function MyComplaintsPage() {
  const user = useSession((s) => s.user);
  const storeComplaints = useGrievanceStore((s) => s.complaints);

  const [lang, setLang] = useState<ConsumerLang>("en");
  const t = MY_COPY[lang];

  const [items, setItems] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listComplaints();
      setItems(rows);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load complaints."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    if (!loading) setItems(storeComplaints);
  }, [storeComplaints, loading]);

  const myComplaints = useMemo(() => {
    const acct = user?.consumer_account?.replace(/\s+/g, "");
    if (!acct) return items.slice(0, 4);
    const matching = items.filter(
      (c) =>
        c.consumer_account.replace(/\s+/g, "") === acct ||
        Number(c.id.replace("DEMO-", "")) >= 115
    );
    return matching.length > 0 ? matching : items.slice(0, 3);
  }, [items, user?.consumer_account]);

  return (
    <ConsumerShell lang={lang} onLangChange={setLang}>
      <main className="flex-1 px-gutter-md lg:px-gutter-lg py-gutter-lg lg:py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-sm">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              {t.eyebrow} •{" "}
              <span className="font-mono tabular-nums">
                {user?.consumer_account ?? "4821 7730 15"}
              </span>
            </span>
            <h1 className="font-serif-editorial text-[30px] leading-tight font-medium text-light-on-surface">
              {t.title}
            </h1>
          </div>
          <Link
            href="/file-complaint"
            className="inline-flex items-center gap-1.5 min-h-9 px-gutter-md py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-90 shrink-0"
          >
            <FilePlus2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.fileNew}</span>
          </Link>
        </div>

        {loading ? (
          <>
            <CardSkeleton lines={3} />
            <CardSkeleton lines={3} />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadList()} />
        ) : myComplaints.length === 0 ? (
          <EmptyState
            title={t.emptyTitle}
            description={t.emptyDesc}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {myComplaints.map((c) => (
              <article
                key={c.id}
                className={`bg-light-surface-container-lowest border border-light-outline-variant ${
                  c.safety_flag ? "border-l-[3px] border-l-light-error" : ""
                } rounded p-gutter-lg flex flex-col gap-gutter-sm`}
              >
                <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {c.id}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={c.priority} />
                    <StatusBadge status={c.status} />
                  </div>
                </div>

                <p className="font-body text-body-md text-light-on-surface font-medium">
                  {c.text}
                </p>

                <div className="flex items-center justify-between gap-gutter-sm text-light-on-surface-variant font-mono text-label-sm tabular-nums flex-wrap">
                  <span>
                    {CATEGORY_LABELS[c.category]} • {c.recommended_office}
                  </span>
                  <span>{formatIstTimestamp(c.submitted_at)}</span>
                </div>

                <div className="pt-gutter-sm border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {t.eta}:{" "}
                    <span className="font-mono text-light-on-surface tabular-nums">
                      {c.predicted_hours.toFixed(1)}h
                    </span>
                  </span>
                  <Link
                    href={`/track/${encodeURIComponent(c.id)}`}
                    className="inline-flex items-center gap-1 min-h-8 px-gutter-md py-1 rounded border border-light-outline-variant bg-light-surface text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low"
                  >
                    <span>{t.trackBtn}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </ConsumerShell>
  );
}
