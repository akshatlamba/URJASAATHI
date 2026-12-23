"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, MapPin, ShieldAlert, X } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ConfidenceChip } from "@/components/ConfidenceChip";
import { LocationMap } from "@/components/LocationMap";
import { PriorityBadge } from "@/components/PriorityBadge";
import { ReasonBars } from "@/components/ReasonBars";
import { ReviewActions } from "@/components/ReviewActions";
import { SafetyBanner } from "@/components/SafetyBanner";
import { SlaRiskIndicator } from "@/components/SlaRiskIndicator";
import { CardSkeleton, EmptyState, ErrorState } from "@/components/StateViews";
import { StatusTimeline } from "@/components/StatusTimeline";
import { ComplaintLifecyclePanel } from "@/components/stage2/ComplaintLifecyclePanel";
import { getComplaint, resolveUploadedAssetUrl, submitReview } from "@/lib/api";
import { CATEGORY_LABELS, formatIstTimestamp } from "@/lib/sorting";
import { useGrievanceStore } from "@/lib/store";
import type { Complaint, ReviewDecision, TimelineEvent } from "@/lib/types";

function MapPinPreview({
  label,
  feeder,
  lat,
  lng,
}: {
  label: string;
  feeder?: string;
  lat?: number;
  lng?: number;
}) {
  return (
    <LocationMap
      lat={lat ?? 28.9845}
      lng={lng ?? 77.0189}
      label={label}
      feeder={feeder}
      interactive={false}
      heightClass="h-44"
    />
  );
}

function PoleEvidencePreview({
  photoUrl,
  alt,
  feeder,
}: {
  photoUrl?: string;
  alt: string;
  feeder?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const resolvedUrl = resolveUploadedAssetUrl(photoUrl);

  if (resolvedUrl && !imgFailed) {
    return (
      <>
        <button
          type="button"
          onClick={() => setZoomed(true)}
          className="w-full h-44 rounded overflow-hidden border border-light-outline-variant bg-light-surface block focus:outline-none focus:ring-2 focus:ring-light-primary"
          aria-label="Open full-size evidence photo"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolvedUrl}
            alt={alt}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        </button>

        {zoomed ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Evidence photo preview"
            className="fixed inset-0 z-50 flex items-center justify-center p-gutter-lg bg-black/75 backdrop-blur-[2px]"
            onClick={(e) => {
              if (e.target === e.currentTarget) setZoomed(false);
            }}
          >
            <div className="relative max-w-3xl max-h-[88vh] rounded overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
              <button
                type="button"
                onClick={() => setZoomed(false)}
                aria-label="Close evidence photo preview"
                className="absolute top-2 right-2 w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-light-error"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={resolvedUrl}
                alt={alt}
                className="max-w-full max-h-[85vh] object-contain"
              />
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <div className="w-full h-44 rounded border border-light-outline-variant bg-light-surface flex flex-col items-center justify-center gap-gutter-xs p-gutter-md text-center">
      <ShieldAlert className="w-5 h-5 text-light-outline" aria-hidden="true" />
      <span className="font-mono text-label-sm text-light-on-surface-variant">
        {feeder ? `${feeder} • No photo uploaded` : "No site photo uploaded"}
      </span>
    </div>
  );
}

function buildOperatorTimeline(complaint: Complaint): TimelineEvent[] {
  const submittedLabel = formatIstTimestamp(complaint.submitted_at);
  if (complaint.status === "RESOLVED") {
    return [
      {
        step: 1,
        label: "1. Filed by consumer (Mobile Portal)",
        timestamp: submittedLabel,
        state: "completed",
      },
      {
        step: 2,
        label: complaint.safety_flag
          ? "2. AI safety rule SOP-01 triggered"
          : "2. AI classification & routing computed",
        timestamp: submittedLabel,
        state: "completed",
      },
      {
        step: 3,
        label: `3. Resolved by ${complaint.recommended_office}`,
        timestamp: "Completed",
        state: "completed",
      },
    ];
  }

  if (complaint.status === "IN_PROGRESS") {
    return [
      {
        step: 1,
        label: "1. Filed by consumer (Mobile Portal)",
        timestamp: submittedLabel,
        state: "completed",
      },
      {
        step: 2,
        label: complaint.safety_flag
          ? "2. AI safety rule SOP-01 triggered"
          : "2. AI classification & routing computed",
        timestamp: submittedLabel,
        state: "completed",
      },
      {
        step: 3,
        label: `3. Dispatched to ${complaint.recommended_office}`,
        timestamp: "In progress",
        state: "current",
      },
    ];
  }

  return [
    {
      step: 1,
      label: "1. Filed by consumer (Mobile Portal)",
      timestamp: submittedLabel,
      state: "completed",
    },
    {
      step: 2,
      label: complaint.safety_flag
        ? "2. AI safety rule SOP-01 triggered"
        : "2. AI classification & routing computed",
      timestamp: submittedLabel,
      state: "completed",
    },
    {
      step: 3,
      label: "3. Awaiting operator decision",
      timestamp: "Now",
      state: "current",
    },
  ];
}

export default function ComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const complaintId = decodeURIComponent(params.id ?? "DEMO-101");

  const confidenceThreshold = useGrievanceStore((s) => s.confidenceThreshold);
  const storeComplaint = useGrievanceStore((s) =>
    s.complaints.find((c) => c.id.toUpperCase() === complaintId.toUpperCase())
  );

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getComplaint(complaintId);
      setComplaint(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load complaint details."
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

  const handleDecision = async (decision: ReviewDecision) => {
    setSubmitting(true);
    try {
      const updated = await submitReview(decision);
      setComplaint(updated);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title={`COMPLAINT INTELLIGENCE: ${complaint?.id ?? complaintId.toUpperCase()}`}
      headerLeft={
        <Link
          href="/queue"
          className="inline-flex items-center gap-1.5 min-h-9 px-3 py-1 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
        >
          <ArrowLeft className="w-[15px] h-[15px]" aria-hidden="true" />
          <span className="font-label text-label-sm">Back to Queue</span>
        </Link>
      }
      titleBadge={
        complaint ? <PriorityBadge priority={complaint.priority} size="md" /> : null
      }
      illustrativePosition="right"
    >
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            <CardSkeleton lines={3} />
            <CardSkeleton lines={5} />
          </div>
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <CardSkeleton lines={5} />
            <CardSkeleton lines={4} />
          </div>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void loadComplaint()} />
      ) : !complaint ? (
        <EmptyState
          title={`Complaint ${complaintId} not found`}
          description="Verify the complaint reference ID or return to the triage queue."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* LEFT PRIMARY COLUMN: Complaint Evidence (7 cols) */}
          <section
            aria-label="Consumer complaint details"
            className="lg:col-span-7 flex flex-col gap-gutter-lg"
          >
            {/* Opaque Red Safety Banner: always shown when safety_flag=true regardless of confidence */}
            {complaint.safety_flag ? (
              <SafetyBanner
                variant="inline"
                title="SAFETY PRIORITY:"
                message="Escalate now. Do not wait for model confidence."
              />
            ) : null}

            {/* Consumer Quote Card */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
                <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                  Consumer Statement
                </span>
                <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  {complaint.id}
                  {complaint.consumer_name ? ` • ${complaint.consumer_name}` : ""}
                </span>
              </div>
              <blockquote className="bg-light-surface-container-low border-l-[3px] border-light-secondary rounded-r p-gutter-lg">
                <p className="font-headline text-headline-lg text-light-on-surface text-pretty">
                  &ldquo;{complaint.text}&rdquo;
                </p>
              </blockquote>
            </article>

            {/* Metadata, Map Pin & Attached Photos */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-lg">
              <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                Complaint Metadata &amp; Evidence
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                <div className="rounded p-gutter-md border border-light-outline-variant">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Submitted Time
                  </span>
                  <p className="font-mono text-mono-md text-light-on-surface mt-1 tabular-nums">
                    {formatIstTimestamp(complaint.submitted_at)}
                  </p>
                </div>
                <div className="rounded p-gutter-md border border-light-outline-variant">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Consumer Number
                  </span>
                  <p className="font-mono text-mono-md text-light-on-surface mt-1 tabular-nums">
                    {complaint.consumer_account}
                  </p>
                </div>
                <div className="rounded p-gutter-md border border-light-outline-variant">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Feeder
                  </span>
                  <p className="font-mono text-mono-md text-light-on-surface mt-1">
                    {complaint.feeder ?? complaint.recommended_office}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center gap-1.5 min-h-[20px]">
                    <MapPin
                      className="w-[15px] h-[15px] text-light-error shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-body text-body-sm text-light-on-surface truncate">
                      {complaint.location?.label ?? complaint.recommended_office}
                    </span>
                  </div>
                  <MapPinPreview
                    label={complaint.location?.label ?? complaint.recommended_office}
                    feeder={complaint.feeder}
                    lat={complaint.location?.lat}
                    lng={complaint.location?.lng}
                  />
                </div>

                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center min-h-[20px]">
                    <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                      Attached Photos{" "}
                      <span className="font-mono tabular-nums">
                        ({complaint.photo_url ? 1 : 0})
                      </span>
                    </span>
                  </div>
                  <PoleEvidencePreview
                    photoUrl={complaint.photo_url}
                    alt={`Consumer evidence photo for ${complaint.id}`}
                    feeder={complaint.feeder}
                  />
                </div>
              </div>
            </article>

            {/* Status Timeline */}
            <StatusTimeline events={buildOperatorTimeline(complaint)} />
          </section>

          {/* RIGHT DETAIL RAIL: AI Recommendation & Human Review (5 cols) */}
          <aside
            aria-label="AI recommendation and human review"
            className="lg:col-span-5 flex flex-col gap-gutter-lg"
          >
            {/* AI Recommendation Labelled Rows + SLA Bar */}
            <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-lg">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
                  AI RECOMMENDATION
                </h2>
                <span className="px-2 py-0.5 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-label-sm text-light-on-surface-variant">
                  Model v2.5
                </span>
              </div>

              <div className="divide-y divide-light-outline-variant border border-light-outline-variant rounded overflow-hidden">
                <div className="px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Category
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">
                    {CATEGORY_LABELS[complaint.category]}
                  </span>
                </div>
                <div className="px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Recommended office
                  </span>
                  <span className="font-title text-title-md text-light-on-surface">
                    {complaint.recommended_office}
                  </span>
                </div>
                <div className="px-gutter-md py-gutter-md flex items-center justify-between gap-gutter-md">
                  <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
                    Predicted resolution
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {complaint.predicted_hours.toFixed(1)} hours
                  </span>
                </div>
                <div className="px-gutter-md py-gutter-md">
                  <SlaRiskIndicator
                    predictedHours={complaint.predicted_hours}
                    slaLimitHours={complaint.sla_limit_hours}
                    slaRisk={complaint.sla_risk}
                    variant="detailed"
                    showHoursFooter={false}
                  />
                </div>
              </div>

              <ConfidenceChip
                confidence={complaint.confidence}
                needsReview={complaint.needs_review}
                threshold={confidenceThreshold}
                variant="detailed"
              />
            </article>

            {/* Why this suggestion (SHAP-style bars) */}
            <ReasonBars
              reasons={complaint.reasons}
              safetyFlag={complaint.safety_flag}
            />

            {/* Human Review Panel */}
            <ReviewActions
              complaint={complaint}
              submitting={submitting}
              enableShortcuts
              compact
              onDecision={handleDecision}
            />
          </aside>
        </div>
      )}

      {!loading && !error && complaint ? (
        <ComplaintLifecyclePanel
          complaintId={complaint.id}
          hasSafetyFlag={complaint.safety_flag}
          onUpdated={() => void loadComplaint()}
        />
      ) : null}
    </AppShell>
  );
}
