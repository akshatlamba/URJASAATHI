"use client";

import { create } from "zustand";
import { useSession } from "./session-store";
import type {
  AuditLogEntry,
  Category,
  Complaint,
  Priority,
  ReviewDecision,
  SubmitComplaintPayload,
} from "./types";
import { INITIAL_AUDIT_LOG, INITIAL_MOCK_COMPLAINTS } from "./mocks";
import {
  CATEGORY_LABELS,
  CONFIDENCE_THRESHOLD,
  formatIstTimestamp,
} from "./sorting";

interface GrievanceStoreState {
  complaints: Complaint[];
  auditLog: AuditLogEntry[];
  confidenceThreshold: number;
  lastSafetyPulseAt: number | null;
  submitNewComplaint: (payload: SubmitComplaintPayload) => Complaint;
  applyReviewDecision: (decision: ReviewDecision) => Complaint | null;
  markFalseAlarm: (complaintId: string, reason: string) => Complaint | null;
  setConfidenceThreshold: (threshold: number) => void;
  resetStore: () => void;
}

function inferMockComplaint(
  payload: SubmitComplaintPayload,
  nextIdNumber: number
): Complaint {
  const lower = payload.text.toLowerCase();
  const hasSafetyKeyword =
    payload.category_hint === "SAFETY" ||
    /spark|wire|hanging|shock|fire|pole|transformer smoke|burn/.test(lower);

  let category: Category = payload.category_hint ?? "SUPPLY";
  if (hasSafetyKeyword) category = "SAFETY";
  else if (/bill|tariff|invoice|amount|overcharg|deposit/.test(lower))
    category = "BILLING";
  else if (/meter|lcd|reading|seal|terminal/.test(lower)) category = "METER";

  const priority: Priority = hasSafetyKeyword
    ? "URGENT"
    : category === "SUPPLY"
      ? "HIGH"
      : "NORMAL";

  const confidence = hasSafetyKeyword
    ? 0.62
    : category === "BILLING"
      ? 0.72
      : 0.86;

  const recommended_office =
    category === "BILLING"
      ? "HSR Billing Cell"
      : category === "METER"
        ? "Malleswaram Wing"
        : hasSafetyKeyword
          ? "Sector 14 Sub-Division"
          : "Koramangala O&M";

  const predicted_hours = hasSafetyKeyword
    ? 5.0
    : category === "SUPPLY"
      ? 3.0
      : category === "METER"
        ? 12.0
        : 18.0;

  const sla_limit_hours = hasSafetyKeyword
    ? 4.0
    : category === "SUPPLY"
      ? 4.0
      : 24.0;

  const sla_risk =
    predicted_hours > sla_limit_hours
      ? "HIGH"
      : predicted_hours / sla_limit_hours >= 0.65
        ? "MEDIUM"
        : "LOW";

  const keywords: Array<{ feature: string; contribution: number }> = [];
  if (lower.includes("spark")) keywords.push({ feature: "sparking", contribution: 0.41 });
  if (lower.includes("pole")) keywords.push({ feature: "pole", contribution: 0.24 });
  if (lower.includes("school")) keywords.push({ feature: "school", contribution: 0.18 });
  if (lower.includes("wire")) keywords.push({ feature: "wire", contribution: 0.36 });
  if (lower.includes("bill")) keywords.push({ feature: "bill", contribution: 0.34 });
  if (lower.includes("meter")) keywords.push({ feature: "meter", contribution: 0.32 });
  if (keywords.length === 0) {
    keywords.push(
      { feature: category.toLowerCase(), contribution: 0.31 },
      { feature: "feeder_history", contribution: 0.19 },
      { feature: "filing_hour", contribution: 0.12 }
    );
  }

  return {
    id: `DEMO-${nextIdNumber}`,
    text: payload.text.trim(),
    consumer_account: payload.consumer_account.trim() || "4821 7730 15",
    submitted_at: new Date().toISOString(),
    status: "OPEN",
    category,
    recommended_office,
    predicted_hours,
    sla_limit_hours,
    sla_risk,
    priority,
    confidence,
    needs_review: confidence < CONFIDENCE_THRESHOLD,
    safety_flag: hasSafetyKeyword,
    reasons: keywords,
    photo_url: payload.photo_url,
    location: payload.location ?? {
      lat: 28.9845,
      lng: 77.0189,
      label: `${recommended_office} • 11 kV Rai Feeder`,
    },
    feeder: "11 kV Rai Feeder",
    safety_rule: hasSafetyKeyword
      ? "SOP-01: Immediate hazard keyword match (safety overrides confidence)"
      : undefined,
    nearest_unit: `${recommended_office} Unit A`,
    distance_km: 1.1,
    eta_mins: 8,
  };
}

export const useGrievanceStore = create<GrievanceStoreState>((set, get) => ({
  complaints: INITIAL_MOCK_COMPLAINTS,
  auditLog: INITIAL_AUDIT_LOG,
  confidenceThreshold: CONFIDENCE_THRESHOLD,
  lastSafetyPulseAt: null,

  submitNewComplaint: (payload) => {
    const existing = get().complaints;
    const maxNum = existing.reduce((max, item) => {
      const m = /^DEMO-(\d+)$/.exec(item.id);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 100);
    const created = inferMockComplaint(payload, maxNum + 1);
    set((state) => ({
      complaints: [created, ...state.complaints],
      lastSafetyPulseAt: created.safety_flag ? Date.now() : state.lastSafetyPulseAt,
    }));
    return created;
  },

  applyReviewDecision: (decision) => {
    const existing = get().complaints.find((c) => c.id === decision.complaint_id);
    if (!existing) return null;

    const nextCategory = decision.category ?? existing.category;
    const nextOffice = decision.office ?? existing.recommended_office;
    const nextPriority =
      decision.action === "ESCALATE"
        ? "URGENT"
        : decision.priority ?? existing.priority;
    const nextSafetyFlag =
      decision.action === "ESCALATE" ? true : existing.safety_flag;
    const nextStatus =
      decision.action === "ACCEPT" || decision.action === "CORRECT"
        ? "IN_PROGRESS"
        : "IN_PROGRESS";

    const updated: Complaint = {
      ...existing,
      category: nextCategory,
      recommended_office: nextOffice,
      priority: nextPriority,
      safety_flag: nextSafetyFlag,
      sla_risk: decision.action === "ESCALATE" ? "HIGH" : existing.sla_risk,
      needs_review: false,
      status: nextStatus,
    };

    const decisionLabel: AuditLogEntry["final_decision"] =
      decision.action === "ESCALATE"
        ? "Escalated"
        : decision.action === "CORRECT"
          ? "Corrected"
          : "Accepted";

    const changed =
      decision.action !== "ACCEPT" ||
      nextCategory !== existing.category ||
      nextOffice !== existing.recommended_office ||
      nextPriority !== existing.priority;

    const reviewerName = useSession.getState().user?.name ?? "Neha Sharma";

    const auditEntry: AuditLogEntry = {
      id: `AUD-${900 + get().auditLog.length + 1}`,
      complaint_id: existing.id,
      timestamp: formatIstTimestamp(new Date().toISOString()),
      ai_prediction: `${CATEGORY_LABELS[existing.category]} (${existing.confidence.toFixed(2)})`,
      model_version: "v2.4",
      reviewer: reviewerName,
      final_decision: decisionLabel,
      changed,
      before: `Category: ${existing.category} • Priority: ${existing.priority} • Office: ${existing.recommended_office}`,
      after:
        decision.action === "ACCEPT" && !changed
          ? "Unchanged — Accepted as recommended"
          : `Category: ${nextCategory} • Priority: ${nextPriority} • Office: ${nextOffice}${decision.comment ? ` • Note: ${decision.comment}` : ""}`,
      comment: decision.comment,
    };

    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === updated.id ? updated : c
      ),
      auditLog: [auditEntry, ...state.auditLog],
      lastSafetyPulseAt:
        decision.action === "ESCALATE" ? Date.now() : state.lastSafetyPulseAt,
    }));

    return updated;
  },

  markFalseAlarm: (complaintId, reason) => {
    const existing = get().complaints.find((c) => c.id === complaintId);
    if (!existing) return null;

    const updated: Complaint = {
      ...existing,
      safety_flag: false,
      priority: "NORMAL",
      needs_review: false,
      status: "RESOLVED",
    };

    const reviewerName = useSession.getState().user?.name ?? "Neha Sharma";

    const auditEntry: AuditLogEntry = {
      id: `AUD-${900 + get().auditLog.length + 1}`,
      complaint_id: existing.id,
      timestamp: formatIstTimestamp(new Date().toISOString()),
      ai_prediction: `${CATEGORY_LABELS[existing.category]} (${existing.confidence.toFixed(2)})`,
      model_version: "v2.4",
      reviewer: reviewerName,
      final_decision: "Corrected",
      changed: true,
      before: `Safety Alert: true • Priority: ${existing.priority}`,
      after: `Marked false alarm & closed — Reason: ${reason}`,
      comment: reason,
    };

    set((state) => ({
      complaints: state.complaints.map((c) =>
        c.id === updated.id ? updated : c
      ),
      auditLog: [auditEntry, ...state.auditLog],
    }));

    return updated;
  },

  setConfidenceThreshold: (threshold) => {
    set((state) => ({
      confidenceThreshold: threshold,
      complaints: state.complaints.map((c) => ({
        ...c,
        needs_review: c.confidence < threshold && c.status === "OPEN",
      })),
    }));
  },

  resetStore: () => {
    set({
      complaints: INITIAL_MOCK_COMPLAINTS,
      auditLog: INITIAL_AUDIT_LOG,
      confidenceThreshold: CONFIDENCE_THRESHOLD,
      lastSafetyPulseAt: null,
    });
  },
}));
