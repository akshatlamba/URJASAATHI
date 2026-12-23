"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RotateCcw, ShieldCheck } from "lucide-react";
import {
  confirmComplaintResolution,
  getComplaintHistory,
  reopenComplaint,
  type ComplaintHistoryResponse,
} from "@/lib/api";

export function ConsumerVerificationPanel({
  complaintId,
  onUpdated,
}: {
  complaintId: string;
  onUpdated?: () => void;
}) {
  const [history, setHistory] = useState<ComplaintHistoryResponse | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const h = await getComplaintHistory(complaintId);
      setHistory(h);
    } catch {
      // ignore if offline
    }
  }, [complaintId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleConfirm = async (outcome: "CONFIRMED" | "UNRESOLVED" | "UNABLE_TO_CONFIRM") => {
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await confirmComplaintResolution(complaintId, {
        outcome,
        notes: reason.trim() || undefined,
      });
      setReason("");
      setFeedback(`Recorded consumer outcome: ${res.lifecycle_stage}`);
      await loadHistory();
      onUpdated?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record confirmation.");
    } finally {
      setBusy(false);
    }
  };

  const handleReopen = async () => {
    if (reason.trim().length < 3) {
      setError("Please describe why the issue is still unresolved.");
      return;
    }
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await reopenComplaint(complaintId, reason.trim());
      setReason("");
      setFeedback(`Complaint reopened (${res.lifecycle_stage}, count ${res.reopen_count}).`);
      await loadHistory();
      onUpdated?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not reopen complaint.");
    } finally {
      setBusy(false);
    }
  };

  const stage = history?.current_stage ?? "OPEN";
  const showConfirm = stage === "DEPARTMENT_VERIFIED";
  const showReopen = [
    "RESOLVED",
    "DEPARTMENT_VERIFIED",
    "UNRESOLVED",
    "UNABLE_TO_CONFIRM",
    "FIELD_COMPLETED_PENDING_VERIFICATION",
  ].includes(stage);

  return (
    <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-primary" aria-hidden="true" />
          <h2 className="font-label text-label-sm uppercase text-on-surface-variant">
            Verification &amp; History
          </h2>
        </div>
        <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-surface-container text-on-surface">
          {stage}
        </span>
      </div>

      {feedback ? (
        <p role="status" className="text-label-sm text-success flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          {feedback}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-label-sm text-error">
          {error}
        </p>
      ) : null}

      {(showConfirm || showReopen) ? (
        <div className="flex flex-col gap-2">
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              showConfirm
                ? "Optional note about supply restoration or quality..."
                : "Describe why this issue needs to be reopened..."
            }
            className="w-full px-3 py-2 rounded border border-outline-variant bg-surface text-body-sm"
          />
          {showConfirm ? (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm("CONFIRMED")}
                className="min-h-9 px-3 rounded bg-success text-on-success font-label text-label-sm disabled:opacity-60"
              >
                Confirm Resolved
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm("UNRESOLVED")}
                className="min-h-9 px-3 rounded border border-error text-error font-label text-label-sm disabled:opacity-60"
              >
                Still Unresolved
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirm("UNABLE_TO_CONFIRM")}
                className="min-h-9 px-3 rounded border border-outline-variant text-on-surface font-label text-label-sm disabled:opacity-60"
              >
                Unable to Confirm
              </button>
            </div>
          ) : null}
          {showReopen ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleReopen()}
              className="self-start inline-flex items-center gap-1.5 min-h-9 px-3 rounded border border-error text-error font-label text-label-sm disabled:opacity-60"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reopen Complaint
            </button>
          ) : null}
        </div>
      ) : (
        <p className="text-[12px] text-on-surface-variant">
          Consumer confirmation unlocks after field completion and separate department verification.
        </p>
      )}

      {history && history.events.length > 0 ? (
        <ol className="divide-y divide-outline-variant border border-outline-variant rounded overflow-hidden mt-1">
          {history.events.slice(-6).map((ev) => (
            <li key={ev.id} className="px-3 py-2 text-[12px] flex flex-col gap-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-on-surface">{ev.to_stage}</span>
                <span className="font-mono text-[10px] text-on-surface-variant">{ev.actor_role}</span>
              </div>
              {ev.notes ? <p className="text-on-surface-variant">{ev.notes}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
