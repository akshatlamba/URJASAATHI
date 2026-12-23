"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CopyCheck, History, Send, ShieldCheck } from "lucide-react";
import {
  assignComplaint,
  getComplaintDuplicates,
  getComplaintHistory,
  verifyComplaint,
  type ComplaintHistoryResponse,
  type DuplicateCandidate,
} from "@/lib/api";

export function ComplaintLifecyclePanel({
  complaintId,
  hasSafetyFlag,
  onUpdated,
}: {
  complaintId: string;
  hasSafetyFlag: boolean;
  onUpdated?: () => void;
}) {
  const [history, setHistory] = useState<ComplaintHistoryResponse | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateCandidate[]>([]);
  const [assignee, setAssignee] = useState("Rajesh Kumar");
  const [verifyNotes, setVerifyNotes] = useState("");
  const [clearSafety, setClearSafety] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [hist, dups] = await Promise.all([
        getComplaintHistory(complaintId),
        getComplaintDuplicates(complaintId).catch(() => ({ count: 0, candidates: [] })),
      ]);
      setHistory(hist);
      setDuplicates(dups.candidates);
    } catch {
      // Keep panel gracefully quiet if user role cannot query duplicates
    }
  }, [complaintId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleAssign = async () => {
    if (!assignee.trim()) return;
    setBusy(true);
    setMessage(null);
    setErrMsg(null);
    try {
      const res = await assignComplaint(complaintId, assignee.trim());
      setMessage(`Assigned to ${assignee.trim()} (${res.lifecycle_stage}).`);
      await loadAll();
      onUpdated?.();
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Failed to assign crew.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerify = async (outcome: "VERIFIED" | "REJECTED_NEEDS_REWORK") => {
    if (verifyNotes.trim().length < 3) {
      setErrMsg("Enter verification notes (minimum 3 characters).");
      return;
    }
    setBusy(true);
    setMessage(null);
    setErrMsg(null);
    try {
      const res = await verifyComplaint(complaintId, {
        outcome,
        notes: verifyNotes.trim(),
        clear_safety_flag: outcome === "VERIFIED" && clearSafety,
      });
      setVerifyNotes("");
      setMessage(`Updated stage: ${res.lifecycle_stage}`);
      await loadAll();
      onUpdated?.();
    } catch (e) {
      setErrMsg(e instanceof Error ? e.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  };

  const canVerify =
    history?.current_stage === "FIELD_COMPLETED_PENDING_VERIFICATION" ||
    history?.current_stage === "IN_PROGRESS" ||
    history?.current_stage === "ESCALATED";

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg mt-gutter-lg">
      {/* Verified Lifecycle & Actions */}
      <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="font-label text-label-sm uppercase text-on-surface-variant">
              Verified Resolution Lifecycle
            </h2>
          </div>
          {history ? (
            <span className="px-2 py-0.5 rounded bg-surface-container font-mono text-[11px] text-on-surface">
              {history.current_stage}
              {history.reopen_count > 0 ? ` • Reopened ${history.reopen_count}×` : ""}
            </span>
          ) : null}
        </div>

        {message ? (
          <p role="status" className="text-label-sm text-success flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {message}
          </p>
        ) : null}
        {errMsg ? (
          <p role="alert" className="text-label-sm text-error">
            {errMsg}
          </p>
        ) : null}

        {/* Assign Crew */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            placeholder="Field crew / technician name"
            aria-label="Assign field crew"
            className="flex-1 min-h-9 px-3 rounded border border-outline-variant bg-surface text-body-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleAssign()}
            className="inline-flex items-center justify-center gap-1.5 min-h-9 px-3.5 rounded bg-primary text-on-primary font-label text-label-sm disabled:opacity-60"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            Assign Crew
          </button>
        </div>

        {/* Separate Department Verification */}
        {canVerify ? (
          <div className="border border-outline-variant rounded p-3 flex flex-col gap-2 bg-surface-container">
            <div className="flex items-center gap-1.5 font-label text-label-sm text-on-surface">
              <ShieldCheck className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Department Verification (separate from field submission)</span>
            </div>
            <textarea
              rows={2}
              value={verifyNotes}
              onChange={(e) => setVerifyNotes(e.target.value)}
              placeholder="Record verification check (photo review, voltage reading, etc.)..."
              className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-sm"
            />
            {hasSafetyFlag ? (
              <label className="inline-flex items-center gap-2 text-body-sm text-on-surface-variant">
                <input
                  type="checkbox"
                  checked={clearSafety}
                  onChange={(e) => setClearSafety(e.target.checked)}
                />
                <span>Clear safety alert after verifying site is safe</span>
              </label>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleVerify("VERIFIED")}
                className="min-h-9 px-3 rounded bg-success text-on-success font-label text-label-sm disabled:opacity-60"
              >
                Verify Resolution
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleVerify("REJECTED_NEEDS_REWORK")}
                className="min-h-9 px-3 rounded border border-error text-error font-label text-label-sm disabled:opacity-60"
              >
                Return for Rework
              </button>
            </div>
          </div>
        ) : null}

        {/* Immutable Event History */}
        {history && history.events.length > 0 ? (
          <ol className="divide-y divide-outline-variant border border-outline-variant rounded overflow-hidden">
            {history.events.map((ev) => (
              <li key={ev.id} className="px-3 py-2 flex flex-col gap-0.5 text-body-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-medium text-on-surface">
                    {ev.from_stage ? `${ev.from_stage} → ` : ""}
                    {ev.to_stage}
                  </span>
                  <span className="font-mono text-[10px] text-on-surface-variant">
                    {ev.actor_name} ({ev.actor_role})
                  </span>
                </div>
                {ev.notes ? (
                  <p className="text-[12px] text-on-surface-variant">{ev.notes}</p>
                ) : null}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-body-sm text-on-surface-variant">
            No lifecycle transitions logged yet for this record.
          </p>
        )}
      </div>

      {/* Duplicate Candidates (Never Auto-Discarded) */}
      <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CopyCheck className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="font-label text-label-sm uppercase text-on-surface-variant">
              Possible Duplicates ({duplicates.length})
            </h2>
          </div>
        </div>
        <p className="text-[11px] text-on-surface-variant">
          Individual consumer complaints are never auto-discarded. Candidates are surfaced for officer review only.
        </p>

        {duplicates.length === 0 ? (
          <p className="text-body-sm text-on-surface-variant border border-dashed border-outline-variant rounded p-3">
            No high-similarity duplicate candidates detected in the active window.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {duplicates.map((d) => (
              <li
                key={d.pair_key}
                className="rounded border border-outline-variant bg-surface-container p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href={`/complaints/${encodeURIComponent(d.candidate_id)}`}
                    className="font-mono text-mono-md text-primary hover:underline"
                  >
                    {d.candidate_id}
                  </Link>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-warning-container text-on-warning-container tabular-nums">
                    {Math.round(d.similarity_score * 100)}% match
                  </span>
                </div>
                <p className="text-body-sm text-on-surface line-clamp-2">{d.candidate_text}</p>
                <p className="font-mono text-[10px] text-on-surface-variant">
                  {d.reasons.join(" • ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
