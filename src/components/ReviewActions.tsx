"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import { useSession } from "@/lib/session-store";
import type { Category, Complaint, Priority, ReviewDecision } from "@/lib/types";
import { CATEGORY_LABELS, OFFICES } from "@/lib/sorting";

interface ReviewActionsProps {
  complaint: Complaint;
  onDecision: (decision: ReviewDecision) => Promise<void> | void;
  submitting?: boolean;
  enableShortcuts?: boolean;
  compact?: boolean;
}

const ALL_CATEGORIES: Category[] = ["SAFETY", "SUPPLY", "METER", "BILLING"];
const ALL_PRIORITIES: Priority[] = ["URGENT", "HIGH", "NORMAL"];

export function ReviewActions({
  complaint,
  onDecision,
  submitting = false,
  enableShortcuts = true,
  compact = false,
}: ReviewActionsProps) {
  const currentUser = useSession((s) => s.user);
  const [category, setCategory] = useState<Category>(complaint.category);
  const [office, setOffice] = useState<string>(complaint.recommended_office);
  const [priority, setPriority] = useState<Priority>(complaint.priority);
  const [comment, setComment] = useState<string>("");
  const [confirmingEscalate, setConfirmingEscalate] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setCategory(complaint.category);
    setOffice(complaint.recommended_office);
    setPriority(complaint.priority);
    setComment("");
    setConfirmingEscalate(false);
    setFeedback(null);
  }, [complaint.id, complaint.category, complaint.recommended_office, complaint.priority]);

  const officeOptions = OFFICES.includes(office as (typeof OFFICES)[number])
    ? [...OFFICES]
    : [office, ...OFFICES];

  const handleAction = useCallback(
    async (action: ReviewDecision["action"]) => {
      if (submitting) return;
      if (action === "ESCALATE" && !confirmingEscalate) {
        setConfirmingEscalate(true);
        return;
      }

      setConfirmingEscalate(false);
      await onDecision({
        complaint_id: complaint.id,
        action,
        category,
        office,
        priority: action === "ESCALATE" ? "URGENT" : priority,
        comment: comment.trim() || undefined,
      });

      const pastVerb =
        action === "ACCEPT"
          ? "Accepted"
          : action === "CORRECT"
            ? "Corrected"
            : "Escalated";
      const actorName = currentUser?.name ?? "Neha Sharma";
      setFeedback(
        `${pastVerb} decision recorded for ${complaint.id} by ${actorName}.`
      );
    },
    [
      submitting,
      confirmingEscalate,
      onDecision,
      complaint.id,
      category,
      office,
      priority,
      comment,
      currentUser?.name,
    ]
  );

  useEffect(() => {
    if (!enableShortcuts) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === "input" ||
        tag === "textarea" ||
        tag === "select" ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "escape" && confirmingEscalate) {
        e.preventDefault();
        setConfirmingEscalate(false);
        return;
      }
      if (key === "a") {
        e.preventDefault();
        void handleAction("ACCEPT");
      } else if (key === "c") {
        e.preventDefault();
        void handleAction("CORRECT");
      } else if (key === "e") {
        e.preventDefault();
        if (!confirmingEscalate) {
          setConfirmingEscalate(true);
        } else {
          void handleAction("ESCALATE");
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcuts, confirmingEscalate, handleAction]);

  return (
    <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-xl flex flex-col gap-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
        <h2 className="font-headline text-headline-md uppercase text-light-on-surface">
          HUMAN REVIEW DECISION
        </h2>
      </div>

      <div
        className={`grid grid-cols-1 ${
          compact ? "sm:grid-cols-2" : "sm:grid-cols-3"
        } gap-gutter-md`}
      >
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Category
          </span>
          <select
            aria-label="Override category"
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className="min-h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            {ALL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
            Resolving Office
          </span>
          <select
            aria-label="Override resolving office"
            value={office}
            onChange={(e) => setOffice(e.target.value)}
            className="min-h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
          >
            {officeOptions.map((off) => (
              <option key={off} value={off}>
                {off}
              </option>
            ))}
          </select>
        </label>

        {!compact ? (
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              Priority
            </span>
            <select
              aria-label="Override priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="min-h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
            >
              {ALL_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      <label className="flex flex-col gap-1">
        <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
          Operator Note
        </span>
        <textarea
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={`Add dispatch instructions for ${complaint.nearest_unit ?? office}...`}
          className="rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-sm focus:border-light-secondary focus:ring-light-secondary"
        />
      </label>

      {confirmingEscalate ? (
        <div
          role="alertdialog"
          aria-label="Confirm safety escalation"
          className="bg-light-error-container border border-light-error rounded p-gutter-md flex flex-col gap-gutter-sm"
        >
          <div className="flex items-start gap-gutter-sm text-light-on-error-container">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-light-error" aria-hidden="true" />
            <p className="font-body text-body-sm">
              Confirm immediate escalation for{" "}
              <span className="font-mono font-medium">{complaint.id}</span>? This
              pins priority to <strong>URGENT</strong> and notifies the safety
              supervisor.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleAction("ESCALATE")}
              className="inline-flex items-center justify-center gap-1.5 min-h-9 px-gutter-md py-1.5 rounded bg-light-error text-light-on-error font-label text-label-sm uppercase hover:opacity-90 disabled:opacity-50"
            >
              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Confirm Escalate</span>
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmingEscalate(false)}
              className="inline-flex items-center justify-center min-h-9 px-gutter-md py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm hover:bg-light-surface-container-low"
            >
              Cancel (Esc)
            </button>
          </div>
        </div>
      ) : null}

      {feedback ? (
        <div
          role="status"
          className="rounded p-gutter-md bg-light-success-container border border-light-success text-light-on-success-container font-label text-label-sm"
        >
          {feedback}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-light-outline-variant">
        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleAction("ACCEPT")}
          className="inline-flex items-center justify-center gap-1.5 min-h-10 px-gutter-lg py-2 rounded bg-light-success text-light-on-success font-label text-label-lg hover:opacity-90 disabled:opacity-50 transition-opacity duration-state-change"
        >
          <span>Accept</span>
          {enableShortcuts ? (
            <kbd className="px-1 py-0.5 rounded-sm bg-white/20 font-mono text-label-sm leading-none">
              A
            </kbd>
          ) : null}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => void handleAction("CORRECT")}
          className="inline-flex items-center justify-center gap-1.5 min-h-10 px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50 transition-opacity duration-state-change"
        >
          <span>Correct</span>
          {enableShortcuts ? (
            <kbd className="px-1 py-0.5 rounded-sm bg-light-secondary/10 font-mono text-label-sm leading-none">
              C
            </kbd>
          ) : null}
        </button>

        <button
          type="button"
          disabled={submitting}
          onClick={() => setConfirmingEscalate(true)}
          className="inline-flex items-center justify-center gap-1.5 min-h-10 px-gutter-lg py-2 rounded bg-light-error text-light-on-error font-label text-label-lg hover:opacity-90 disabled:opacity-50 transition-opacity duration-state-change"
        >
          <span>Escalate</span>
          {enableShortcuts ? (
            <kbd className="px-1 py-0.5 rounded-sm bg-white/20 font-mono text-label-sm leading-none">
              E
            </kbd>
          ) : null}
        </button>
      </div>
    </article>
  );
}
