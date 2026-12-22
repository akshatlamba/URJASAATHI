"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  ShieldAlert,
} from "lucide-react";
import { LocationMap, buildGoogleMapsUrl } from "@/components/LocationMap";
import { PriorityBadge } from "@/components/PriorityBadge";
import { SafetyBanner } from "@/components/SafetyBanner";
import { CardSkeleton } from "@/components/StateViews";
import { TechnicianShell } from "@/components/TechnicianShell";
import {
  completeTechnicianTask,
  getComplaint,
  resolveUploadedAssetUrl,
  uploadSitePhoto,
} from "@/lib/api";
import type { Complaint } from "@/lib/types";

const SAFETY_CHECKLIST = [
  "Wear insulated gloves, helmet & safety shoes (PPE)",
  "Verify feeder isolation & place Lockout/Tagout tag",
  "Confirm public area cordoned off around fault site",
  "Complete repair, voltage check & conductor clearance",
  "Capture post-repair proof photograph",
] as const;

type TabKey = "details" | "navigate" | "checklist" | "proof";

export default function TechnicianTaskDetailPage() {
  const params = useParams<{ id: string }>();
  const taskId = decodeURIComponent(params.id ?? "DEMO-101");

  const [task, setTask] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("details");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState("");
  const [proofPreview, setProofPreview] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    getComplaint(taskId)
      .then((c) => {
        setTask(c);
        if (c.status === "RESOLVED") setCompleted(true);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Task not found."))
      .finally(() => setLoading(false));
  }, [taskId]);

  const handlePickProofPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? "");
      setProofPreview(dataUrl);
      setUploading(true);
      try {
        const up = await uploadSitePhoto(dataUrl, file.name);
        setProofUrl(up.url);
        setProofPreview(resolveUploadedAssetUrl(up.url) ?? dataUrl);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Photo upload failed.");
      } finally {
        setUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!task) return;
    if (!notes.trim()) {
      setError("Please enter repair notes before submitting.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const items = SAFETY_CHECKLIST.filter((label) => checked[label]);
      await completeTechnicianTask(task.id, {
        notes: notes.trim(),
        proof_photo_url: proofUrl,
        checklist_completed: items,
      });
      setCompleted(true);
      setTask({
        ...task,
        status: "RESOLVED",
        safety_flag: false,
        photo_url: proofUrl ?? task.photo_url,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete task.");
    } finally {
      setSubmitting(false);
    }
  };

  const lat = task?.location?.lat ?? 28.9845;
  const lng = task?.location?.lng ?? 77.0189;
  const evidenceUrl = resolveUploadedAssetUrl(task?.photo_url);

  const checklistSection = (
    <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-title-md text-on-surface flex items-center gap-2">
          <CheckSquare className="w-4 h-4 text-primary" aria-hidden="true" />
          Field Safety Checklist
        </h2>
        <span className="font-mono text-[11px] text-on-surface-variant tabular-nums">
          {Object.values(checked).filter(Boolean).length} / {SAFETY_CHECKLIST.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {SAFETY_CHECKLIST.map((item) => (
          <label
            key={item}
            className="flex items-start gap-3 p-3 rounded border border-outline-variant bg-surface-container/50 cursor-pointer"
          >
            <input
              type="checkbox"
              checked={Boolean(checked[item])}
              onChange={(e) =>
                setChecked((prev) => ({ ...prev, [item]: e.target.checked }))
              }
              className="mt-0.5 w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body text-body-sm text-on-surface">{item}</span>
          </label>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setTab("proof")}
        className="lg:hidden w-full min-h-10 rounded bg-primary text-on-primary font-label text-label-sm"
      >
        Proceed to Proof of Work →
      </button>
    </section>
  );

  const proofSection = (
    <section className="rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex flex-col gap-4">
      {completed ? (
        <div
          role="status"
          className="rounded border border-success bg-success-container p-gutter-md flex items-start gap-3 text-on-success-container"
        >
          <CheckCircle2 className="w-5 h-5 text-success shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-label text-label-lg font-semibold">
              Resolution Report Submitted
            </p>
            <p className="font-body text-body-sm mt-0.5">
              {task?.id} is marked RESOLVED and logged in the audit trail.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleComplete(e)} className="flex flex-col gap-4">
          <div>
            <h2 className="font-headline text-title-md text-on-surface">
              Upload Site Proof &amp; Close Job
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Attach post-repair photo from your device and record field notes.
            </p>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePickProofPhoto}
            className="hidden"
          />

          {proofPreview ? (
            <div className="relative rounded overflow-hidden border border-outline-variant">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={proofPreview}
                alt="Proof of work preview"
                className="w-full h-48 object-cover"
              />
              {uploading ? (
                <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                  <Loader2 className="w-6 h-6 text-white animate-spin" />
                </div>
              ) : null}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-32 rounded border border-dashed border-primary bg-primary-container/30 text-on-surface flex flex-col items-center justify-center gap-2 hover:bg-primary-container/50 transition-colors"
            >
              <Camera className="w-6 h-6 text-primary" aria-hidden="true" />
              <span className="font-label text-label-sm">
                Capture / Choose Repair Photo
              </span>
            </button>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="repair-notes" className="font-label text-label-sm text-on-surface">
              Repair Notes &amp; Completion Summary
            </label>
            <textarea
              id="repair-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Replaced damaged pin insulator, cleared arcing conductor, restored 11 kV supply."
              className="w-full p-3 rounded border border-outline-variant bg-surface text-on-surface font-body text-body-sm focus:border-primary"
            />
          </div>

          {error ? (
            <p role="alert" className="font-body text-body-sm text-error">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting || uploading}
            className="w-full min-h-11 rounded bg-success text-on-success font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Confirm Job Completion</span>
          </button>
        </form>
      )}
    </section>
  );

  return (
    <TechnicianShell title={task?.id ?? taskId}>
      <main className="px-gutter-md lg:px-gutter-lg py-gutter-md lg:py-gutter-lg flex flex-col gap-gutter-md lg:gap-gutter-lg">
        <Link
          href="/technician"
          className="inline-flex items-center gap-1.5 font-label text-label-sm text-on-surface-variant hover:text-on-surface self-start"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to My Tasks</span>
        </Link>

        {loading ? (
          <CardSkeleton lines={5} />
        ) : !task ? (
          <div
            role="alert"
            className="rounded border border-error bg-error-container p-gutter-md text-on-error-container font-label text-label-sm"
          >
            {error ?? "Task not found."}
          </div>
        ) : (
          <>
            {task.safety_flag && !completed ? (
              <SafetyBanner
                variant="inline"
                title="ELECTRICAL SAFETY WARNING:"
                message="Confirm feeder isolation and PPE before touching any conductor."
              />
            ) : null}

            {/* Mobile 4-Tab Bar (hidden on lg+ where full 2-col workspace renders) */}
            <div className="lg:hidden grid grid-cols-4 gap-1 p-1 rounded bg-surface-container border border-outline-variant">
              {(
                [
                  { id: "details", label: "Details" },
                  { id: "navigate", label: "Navigate" },
                  { id: "checklist", label: "Checklist" },
                  { id: "proof", label: "Proof" },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`min-h-8 rounded-sm font-label text-[12px] ${
                    tab === t.id
                      ? "bg-surface-card text-primary font-semibold border border-outline-variant"
                      : "text-on-surface-variant"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Responsive Workspace: tabbed on mobile, 2-col side-by-side on desktop (lg+) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
              {/* LEFT: Details + Navigation Map */}
              <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
                <section
                  className={`${
                    tab === "details" ? "flex" : "hidden"
                  } lg:flex rounded-md border border-outline-variant bg-surface-card p-gutter-lg flex-col gap-4`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-mono text-label-sm text-primary font-semibold">
                      {task.id} • {task.feeder ?? task.recommended_office}
                    </span>
                    <PriorityBadge priority={task.priority} size="sm" />
                  </div>
                  <h1 className="font-headline text-headline-md lg:text-headline-lg text-on-surface">
                    {task.text}
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-variant flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-error shrink-0" aria-hidden="true" />
                    <span>{task.location?.label ?? task.recommended_office}</span>
                  </p>

                  {evidenceUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={evidenceUrl}
                      alt={`Evidence photo for ${task.id}`}
                      className="w-full h-56 lg:h-64 object-cover rounded border border-outline-variant"
                    />
                  ) : (
                    <div className="h-32 rounded border border-outline-variant bg-surface flex items-center justify-center gap-2 text-on-surface-variant font-mono text-label-sm">
                      <ShieldAlert className="w-4 h-4" aria-hidden="true" />
                      No consumer photo attached
                    </div>
                  )}

                  <div className="lg:hidden grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTab("navigate")}
                      className="min-h-10 rounded bg-primary text-on-primary font-label text-label-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <Navigation className="w-4 h-4" aria-hidden="true" />
                      Navigate
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("proof")}
                      className="min-h-10 rounded border border-outline-variant bg-surface-container text-on-surface font-label text-label-sm inline-flex items-center justify-center gap-1.5"
                    >
                      <Camera className="w-4 h-4" aria-hidden="true" />
                      Proof of Work
                    </button>
                  </div>
                </section>

                <section
                  className={`${
                    tab === "navigate" ? "flex" : "hidden"
                  } lg:flex flex-col gap-3`}
                >
                  <LocationMap
                    lat={lat}
                    lng={lng}
                    label={task.location?.label ?? task.recommended_office}
                    feeder={task.feeder}
                    interactive={false}
                    heightClass="h-80 lg:h-[380px]"
                  />
                  <a
                    href={buildGoogleMapsUrl(lat, lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-11 rounded bg-primary text-on-primary font-label text-label-lg font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    <span>Start Turn-by-Turn in Google Maps</span>
                  </a>
                </section>
              </div>

              {/* RIGHT (sticky on desktop): Safety Checklist + Proof of Work */}
              <div className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-20">
                <div className={`${tab === "checklist" ? "block" : "hidden"} lg:block`}>
                  {checklistSection}
                </div>
                <div className={`${tab === "proof" ? "block" : "hidden"} lg:block`}>
                  {proofSection}
                </div>
              </div>
            </div>
          </>
        )}
      </main>
    </TechnicianShell>
  );
}
