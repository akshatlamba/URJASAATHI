"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Building2,
  Check,
  Clock,
  Copy,
  Edit3,
  MessageSquare,
  Phone,
} from "lucide-react";
import { type ConsumerLang } from "@/components/ConsumerHeader";
import { ConsumerShell } from "@/components/ConsumerShell";
import { PriorityBadge } from "@/components/PriorityBadge";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/StateViews";
import { StatusTimeline } from "@/components/StatusTimeline";
import { ConsumerVerificationPanel } from "@/components/stage2/ConsumerVerificationPanel";
import { getComplaint } from "@/lib/api";
import { CATEGORY_LABELS, formatIstTimestamp } from "@/lib/sorting";
import { useGrievanceStore } from "@/lib/store";
import type { Complaint, TimelineEvent } from "@/lib/types";

const TRACK_COPY = {
  en: {
    eyebrow: "Grievance Status",
    title: "Track My Complaint",
    received: "Complaint received",
    receivedSub: "Your grievance is logged and routed for action.",
    refId: "Reference ID",
    copy: "Copy",
    copied: "Copied",
    assignedTo: "Assigned To",
    expectedRes: "Expected Resolution",
    withinHours: (h: number) => `Within ${Math.ceil(h)} hours`,
    estimateDisclaimer: "This estimate is a prediction and may change.",
    timelineTitle: "Progress Timeline",
    current: "Current",
    summaryHeading: "Complaint Summary",
    attachedPhoto: "Attached Photo",
    smsTitle: "Send me SMS updates",
    smsSub: "Alerts on +91 98204 51920",
    addDetails: "Add more details",
    contactSupport: "Contact support",
    steps: [
      "1. Filed",
      "2. Recorded",
      "3. Reviewed by operator",
      "4. Assigned to office",
      "5. Field or desk action",
      "6. Resolved",
    ],
  },
  hi: {
    eyebrow: "शिकायत की स्थिति",
    title: "शिकायत की स्थिति देखें",
    received: "शिकायत प्राप्त हुई",
    receivedSub: "आपकी शिकायत दर्ज कर कार्रवाई के लिए भेज दी गई है।",
    refId: "संदर्भ संख्या",
    copy: "कॉपी करें",
    copied: "कॉपी हो गया",
    assignedTo: "संबंधित कार्यालय",
    expectedRes: "अनुमानित समाधान समय",
    withinHours: (h: number) => `${Math.ceil(h)} घंटे के भीतर`,
    estimateDisclaimer: "यह एक अनुमानित समय है और बदल सकता है।",
    timelineTitle: "प्रगति समयरेखा",
    current: "वर्तमान",
    summaryHeading: "शिकायत का विवरण",
    attachedPhoto: "संलग्न फ़ोटो",
    smsTitle: "मुझे SMS अपडेट भेजें",
    smsSub: "+91 98204 51920 पर अलर्ट",
    addDetails: "अधिक विवरण जोड़ें",
    contactSupport: "सहायता से संपर्क करें",
    steps: [
      "1. दर्ज की गई",
      "2. रिकॉर्ड की गई",
      "3. ऑपरेटर द्वारा जाँच",
      "4. कार्यालय को सौंपी गई",
      "5. फील्ड या डेस्क कार्रवाई",
      "6. समाधान पूर्ण",
    ],
  },
} as const;

function buildConsumerTimeline(
  complaint: Complaint,
  lang: ConsumerLang
): TimelineEvent[] {
  const t = TRACK_COPY[lang];
  const ts = formatIstTimestamp(complaint.submitted_at);
  const currentStep =
    complaint.status === "RESOLVED"
      ? 6
      : complaint.status === "IN_PROGRESS"
        ? 4
        : 3;

  return t.steps.map((label, idx) => {
    const step = idx + 1;
    const isCompleted =
      complaint.status === "RESOLVED" ? true : step < currentStep;
    const isCurrent =
      complaint.status !== "RESOLVED" && step === currentStep;

    return {
      step,
      label,
      timestamp: isCompleted ? ts : undefined,
      detail: isCurrent
        ? `${complaint.recommended_office} notified`
        : undefined,
      state: isCompleted ? "completed" : isCurrent ? "current" : "pending",
    };
  });
}

export default function TrackComplaintPage() {
  const params = useParams<{ id: string }>();
  const complaintId = decodeURIComponent(params.id ?? "DEMO-101");

  const storeComplaint = useGrievanceStore((s) =>
    s.complaints.find((c) => c.id.toUpperCase() === complaintId.toUpperCase())
  );

  const [lang, setLang] = useState<ConsumerLang>("en");
  const t = TRACK_COPY[lang];

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [extraNoteOpen, setExtraNoteOpen] = useState(false);
  const [extraNote, setExtraNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getComplaint(complaintId);
      setComplaint(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load complaint status."
      );
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    void loadComplaint();
  }, [loadComplaint]);

  useEffect(() => {
    if (storeComplaint) {
      setComplaint(storeComplaint);
    }
  }, [storeComplaint]);

  const handleCopy = () => {
    if (!complaint) return;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(complaint.id).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ConsumerShell lang={lang} onLangChange={setLang}>
      <main className="flex-1 px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            {t.eyebrow}
          </span>
          <h1 className="font-serif-editorial text-[30px] leading-tight font-medium text-light-on-surface">
            {t.title}
          </h1>
        </div>

        {loading ? (
          <>
            <CardSkeleton lines={3} />
            <CardSkeleton lines={5} />
          </>
        ) : error ? (
          <ErrorState message={error} onRetry={() => void loadComplaint()} />
        ) : !complaint ? (
          <EmptyState
            title={`Reference ${complaintId} not found`}
            description="Check your reference number or file a new complaint."
          />
        ) : (
          <>
            {/* Success State Banner */}
            <section
              aria-label="Complaint confirmation"
              className="bg-light-success-container border border-light-success rounded p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md">
                <div className="w-10 h-10 rounded-full bg-light-success text-light-on-success flex items-center justify-center shrink-0">
                  <Check className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="flex flex-col">
                  <h2 className="font-serif-editorial text-[20px] leading-snug font-medium text-light-on-success-container">
                    {t.received}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-success-container">
                    {t.receivedSub}
                  </p>
                </div>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    {t.refId}
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {complaint.id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-gutter-xs min-h-9 px-gutter-md py-gutter-xs rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="font-label text-label-sm">
                    {copied ? t.copied : t.copy}
                  </span>
                </button>
              </div>
            </section>

            {/* Assigned Office & Expected Resolution Card */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <Building2
                  className="w-5 h-5 text-light-on-surface shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    {t.assignedTo}
                  </span>
                  <p className="font-title text-title-md text-light-on-surface mt-gutter-xs">
                    {complaint.recommended_office}
                    {complaint.nearest_unit
                      ? ` (${complaint.nearest_unit})`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="border-t border-light-outline-variant pt-gutter-md flex items-center gap-gutter-md">
                <Clock
                  className="w-5 h-5 text-light-on-surface shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    {t.expectedRes}
                  </span>
                  <p className="font-title text-title-md text-light-on-surface mt-gutter-xs tabular-nums">
                    {t.withinHours(complaint.predicted_hours)}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-gutter-xs">
                    {t.estimateDisclaimer}
                  </p>
                </div>
              </div>
            </section>

            {/* Vertical 6-step Progress Timeline */}
            <StatusTimeline
              title={t.timelineTitle}
              currentBadgeLabel={t.current}
              events={buildConsumerTimeline(complaint, lang)}
            />

            {/* Complaint Summary Card */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                  {t.summaryHeading}
                </h2>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {formatIstTimestamp(complaint.submitted_at)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <PriorityBadge priority={complaint.priority} />
                <span className="font-mono text-label-sm text-light-on-surface-variant">
                  {CATEGORY_LABELS[complaint.category]} •{" "}
                  {complaint.feeder ?? complaint.recommended_office}
                </span>
              </div>

              <p className="font-body text-body-md text-light-on-surface text-pretty">
                {complaint.text}
              </p>

              {complaint.photo_url ? (
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    {t.attachedPhoto} (
                    <span className="font-mono tabular-nums">1</span>)
                  </span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={complaint.photo_url}
                    alt={`Uploaded evidence for ${complaint.id}`}
                    className="w-full h-36 object-cover rounded border border-light-outline-variant bg-light-surface"
                  />
                </div>
              ) : null}
            </section>

            {/* SMS Notification Toggle */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-md">
                <MessageSquare
                  className="w-5 h-5 text-light-on-surface shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-label text-label-lg text-light-on-surface">
                    {t.smsTitle}
                  </p>
                  <p className="font-mono text-body-sm text-light-on-surface-variant tabular-nums">
                    {t.smsSub}
                  </p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={smsEnabled}
                aria-label={t.smsTitle}
                onClick={() => setSmsEnabled((s) => !s)}
                className={`relative inline-flex items-center w-12 h-7 rounded-full p-1 transition-colors duration-state-change shrink-0 ${
                  smsEnabled ? "bg-light-primary" : "bg-light-outline-variant"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                    smsEnabled
                      ? "bg-light-secondary translate-x-5"
                      : "bg-light-surface-container-lowest translate-x-0"
                  }`}
                />
              </button>
            </section>

            {extraNoteOpen ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
                <textarea
                  rows={2}
                  value={extraNote}
                  onChange={(e) => setExtraNote(e.target.value)}
                  placeholder="Share landmark or gate timing..."
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm"
                />
                <div className="flex items-center justify-between gap-gutter-sm">
                  {noteSaved ? (
                    <span className="font-label text-label-sm text-light-success">
                      Details attached to {complaint.id}
                    </span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (extraNote.trim()) setNoteSaved(true);
                    }}
                    className="min-h-9 px-gutter-md py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                  >
                    Save Note
                  </button>
                </div>
              </div>
            ) : null}

            {/* Secondary Actions */}
            <section className="grid grid-cols-2 gap-gutter-md pb-gutter-lg">
              <button
                type="button"
                onClick={() => setExtraNoteOpen((v) => !v)}
                className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-sm">{t.addDetails}</span>
              </button>

              <Link
                href="/file-complaint"
                className="inline-flex items-center justify-center gap-gutter-xs min-h-11 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <Phone className="w-4 h-4" aria-hidden="true" />
                <span className="font-label text-label-sm">
                  {t.contactSupport}
                </span>
              </Link>
            </section>

            <ConsumerVerificationPanel
              complaintId={complaint.id}
              onUpdated={() => void loadComplaint()}
            />
          </>
        )}
      </main>
    </ConsumerShell>
  );
}
