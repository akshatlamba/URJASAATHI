import type {
  AuditLogEntry,
  CompleteTaskPayload,
  Complaint,
  ComplaintFilters,
  DashboardStats,
  ModelMetrics,
  OutageZone,
  PlannedInterruption,
  ReviewDecision,
  ServiceNotification,
  SubmitComplaintPayload,
  User,
} from "./types";
import { deriveDashboardStats, INITIAL_MODEL_METRICS } from "./mocks";
import {
  MOCK_INTERRUPTIONS,
  MOCK_NOTIFICATIONS,
  MOCK_OUTAGES,
} from "./mocks/field";
import { DEMO_USERS } from "./mocks/users";
import { sortComplaints } from "./sorting";
import { useGrievanceStore } from "./store";

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== "false";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

function resolveApiUrl(path: string): string {
  // In the browser, route /api/* through the Next.js server proxy so the
  // httpOnly session cookie JWT is forwarded as Authorization: Bearer without
  // ever exposing the token to client-side JS or localStorage.
  if (typeof window !== "undefined" && path.startsWith("/api/")) {
    return `/api/proxy/${path.slice("/api/".length)}`;
  }
  return `${API_BASE_URL}${path}`;
}

function mockDelay(): Promise<void> {
  const ms = 320 + Math.floor(Math.random() * 240); // 320-560ms artificial delay
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(resolveApiUrl(path), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => response.statusText);
    throw new Error(`API ${response.status}: ${detail || "Request failed"}`);
  }
  return (await response.json()) as T;
}

export async function submitComplaint(
  payload: SubmitComplaintPayload
): Promise<Complaint> {
  if (USE_MOCKS) {
    await mockDelay();
    return useGrievanceStore.getState().submitNewComplaint(payload);
  }
  return apiFetch<Complaint>("/api/complaints", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getComplaint(id: string): Promise<Complaint> {
  if (USE_MOCKS) {
    await mockDelay();
    const found = useGrievanceStore
      .getState()
      .complaints.find((c) => c.id.toUpperCase() === id.toUpperCase());
    if (!found) {
      throw new Error(`Complaint ${id} not found.`);
    }
    return found;
  }
  return apiFetch<Complaint>(`/api/complaints/${encodeURIComponent(id)}`);
}

export async function listComplaints(
  filters: ComplaintFilters = {}
): Promise<Complaint[]> {
  if (USE_MOCKS) {
    await mockDelay();
    const all = useGrievanceStore.getState().complaints;
    const filtered = all.filter((c) => {
      if (filters.status && filters.status !== "ALL" && c.status !== filters.status)
        return false;
      if (
        filters.category &&
        filters.category !== "ALL" &&
        c.category !== filters.category
      )
        return false;
      if (
        filters.priority &&
        filters.priority !== "ALL" &&
        c.priority !== filters.priority
      )
        return false;
      if (filters.safety_only && !c.safety_flag) return false;
      if (filters.needs_review_only && !c.needs_review) return false;
      if (
        filters.office &&
        filters.office !== "ALL" &&
        c.recommended_office !== filters.office
      )
        return false;
      if (filters.search && filters.search.trim().length > 0) {
        const q = filters.search.trim().toLowerCase();
        const hay = [
          c.id,
          c.text,
          c.recommended_office,
          c.consumer_account,
          c.feeder ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return sortComplaints(filtered);
  }

  const params = new URLSearchParams();
  if (filters.status && filters.status !== "ALL")
    params.set("status", filters.status);
  if (filters.category && filters.category !== "ALL")
    params.set("category", filters.category);
  if (filters.priority && filters.priority !== "ALL")
    params.set("priority", filters.priority);
  if (filters.safety_only) params.set("safety_only", "true");
  if (filters.needs_review_only) params.set("needs_review_only", "true");
  if (filters.office && filters.office !== "ALL")
    params.set("office", filters.office);
  if (filters.search) params.set("search", filters.search);

  const qs = params.toString();
  const items = await apiFetch<Complaint[]>(
    `/api/complaints${qs ? `?${qs}` : ""}`
  );
  return sortComplaints(items);
}

export async function getDashboardStats(): Promise<DashboardStats> {
  if (USE_MOCKS) {
    await mockDelay();
    const complaints = useGrievanceStore.getState().complaints;
    return deriveDashboardStats(complaints);
  }
  return apiFetch<DashboardStats>("/api/dashboard/stats");
}

export async function submitReview(
  decision: ReviewDecision
): Promise<Complaint> {
  if (USE_MOCKS) {
    await mockDelay();
    const updated = useGrievanceStore.getState().applyReviewDecision(decision);
    if (!updated) {
      throw new Error(`Complaint ${decision.complaint_id} not found.`);
    }
    return updated;
  }
  return apiFetch<Complaint>(
    `/api/complaints/${encodeURIComponent(decision.complaint_id)}/review`,
    {
      method: "POST",
      body: JSON.stringify(decision),
    }
  );
}

export async function dismissSafetyAlert(
  complaintId: string,
  reason: string
): Promise<Complaint> {
  if (USE_MOCKS) {
    await mockDelay();
    const updated = useGrievanceStore
      .getState()
      .markFalseAlarm(complaintId, reason);
    if (!updated) {
      throw new Error(`Complaint ${complaintId} not found.`);
    }
    return updated;
  }
  return apiFetch<Complaint>(
    `/api/complaints/${encodeURIComponent(complaintId)}/false-alarm`,
    {
      method: "POST",
      body: JSON.stringify({ reason }),
    }
  );
}

export async function getModelMetrics(): Promise<ModelMetrics> {
  if (USE_MOCKS) {
    await mockDelay();
    const threshold = useGrievanceStore.getState().confidenceThreshold;
    return {
      ...INITIAL_MODEL_METRICS,
      confidence_threshold: threshold,
    };
  }
  return apiFetch<ModelMetrics>("/api/model/metrics");
}

export async function getAuditLog(): Promise<AuditLogEntry[]> {
  if (USE_MOCKS) {
    await mockDelay();
    return useGrievanceStore.getState().auditLog;
  }
  return apiFetch<AuditLogEntry[]>("/api/audit-log");
}

export async function updateConfidenceThreshold(
  confidenceThreshold: number
): Promise<{ confidence_threshold: number; updated_open_records?: number }> {
  if (USE_MOCKS) {
    await mockDelay();
    useGrievanceStore.getState().setConfidenceThreshold(confidenceThreshold);
    return { confidence_threshold: confidenceThreshold };
  }
  const result = await apiFetch<{
    confidence_threshold: number;
    updated_open_records: number;
  }>("/api/model/threshold", {
    method: "PATCH",
    body: JSON.stringify({ confidence_threshold: confidenceThreshold }),
  });
  useGrievanceStore.getState().setConfidenceThreshold(result.confidence_threshold);
  return result;
}

export async function listUsers(): Promise<User[]> {
  if (USE_MOCKS) {
    await mockDelay();
    return DEMO_USERS.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      office: u.office,
      consumer_account: u.consumer_account,
    }));
  }
  return apiFetch<User[]>("/api/users");
}

export function resolveUploadedAssetUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("/api/uploads/")) {
    return `/api/proxy/uploads/${url.slice("/api/uploads/".length)}`;
  }
  return url;
}

export async function uploadSitePhoto(
  dataUrl: string,
  filename?: string
): Promise<{ url: string }> {
  if (USE_MOCKS) {
    await mockDelay();
    return { url: dataUrl };
  }
  const uploaded = await apiFetch<{ url: string }>("/api/uploads/photo", {
    method: "POST",
    body: JSON.stringify({ data_url: dataUrl, filename }),
  });
  return { url: uploaded.url };
}

export interface SendOtpResult {
  sent: boolean;
  phone: string;
  expires_in_seconds: number;
  resend_in_seconds: number;
  demo_mode: boolean;
  demo_code?: string;
}

export async function sendMobileOtp(phone: string): Promise<SendOtpResult> {
  if (USE_MOCKS) {
    await mockDelay();
    const digits = phone.replace(/\D+/g, "");
    if (digits.length !== 10) {
      throw new Error("Enter a valid 10-digit Indian mobile number.");
    }
    const code = "4821";
    return {
      sent: true,
      phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
      expires_in_seconds: 300,
      resend_in_seconds: 15,
      demo_mode: true,
      demo_code: code,
    };
  }
  return apiFetch<SendOtpResult>("/api/otp/send", {
    method: "POST",
    body: JSON.stringify({ phone }),
  });
}

export async function verifyMobileOtp(
  phone: string,
  code: string
): Promise<{ verified: boolean; phone: string }> {
  if (USE_MOCKS) {
    await mockDelay();
    const digits = phone.replace(/\D+/g, "");
    if (code.replace(/\D+/g, "") !== "4821") {
      throw new Error("Invalid OTP code. Enter 4821 in mock mode.");
    }
    return {
      verified: true,
      phone: `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`,
    };
  }
  return apiFetch<{ verified: boolean; phone: string }>("/api/otp/verify", {
    method: "POST",
    body: JSON.stringify({ phone, code }),
  });
}

export async function listInterruptions(): Promise<PlannedInterruption[]> {
  if (USE_MOCKS) {
    await mockDelay();
    return MOCK_INTERRUPTIONS;
  }
  return apiFetch<PlannedInterruption[]>("/api/interruptions");
}

export async function listOutages(): Promise<OutageZone[]> {
  if (USE_MOCKS) {
    await mockDelay();
    return MOCK_OUTAGES;
  }
  return apiFetch<OutageZone[]>("/api/outages");
}

export async function listNotifications(): Promise<ServiceNotification[]> {
  if (USE_MOCKS) {
    await mockDelay();
    return MOCK_NOTIFICATIONS;
  }
  return apiFetch<ServiceNotification[]>("/api/notifications");
}

export async function completeTechnicianTask(
  complaintId: string,
  payload: CompleteTaskPayload
): Promise<{ id: string; status: string; lifecycle_stage?: string; photo_url?: string; completed_by?: string; verification_required?: boolean }> {
  if (USE_MOCKS) {
    await mockDelay();
    useGrievanceStore.getState().applyReviewDecision({
      complaint_id: complaintId,
      action: "ACCEPT",
      comment: `Field proof submitted (pending verification): ${payload.notes}`,
    });
    return {
      id: complaintId,
      status: "IN_PROGRESS",
      lifecycle_stage: "FIELD_COMPLETED_PENDING_VERIFICATION",
      photo_url: payload.proof_photo_url,
      verification_required: true,
    };
  }
  return apiFetch(`/api/technician/tasks/${encodeURIComponent(complaintId)}/complete`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/* Stage 2 Additive Lifecycle, Intelligence, SLA & Feedback API Helpers */

export interface LifecycleHistoryEvent {
  id: string;
  complaint_id: string;
  from_stage: string | null;
  to_stage: string;
  actor_name: string;
  actor_role: string;
  notes?: string | null;
  evidence_ref?: string | null;
  verification_outcome?: string | null;
  created_at: string;
}

export interface ComplaintHistoryResponse {
  complaint_id: string;
  current_stage: string;
  coarse_status: string;
  reopen_count: number;
  verification_outcome?: string | null;
  events: LifecycleHistoryEvent[];
}

export interface DuplicateCandidate {
  pair_key: string;
  candidate_id: string;
  candidate_text: string;
  category: string;
  feeder?: string | null;
  status: string;
  lifecycle_stage?: string;
  hours_apart: number;
  distance_km?: number | null;
  similarity_score: number;
  reasons: string[];
  notice: string;
}

export interface OutageClusterItem {
  cluster_id: string;
  feeder: string;
  office: string;
  member_ids: string[];
  member_count: number;
  safety_flagged_count: number;
  center_lat?: number | null;
  center_lng?: number | null;
  window_hours: number;
  radius_km: number;
  statistical_confidence: number;
  notice: string;
  review_status?: { decision: string; reviewer: string; notes?: string | null } | null;
}

export interface SlaSummaryResponse {
  disclaimer: string;
  active_count: number;
  within_sla_count: number;
  confirmed_breached_count: number;
  approaching_deadline_count: number;
  predicted_high_risk_count: number;
}

export interface OfficerFeedbackItem {
  id: string;
  complaint_id: string;
  original_category: string;
  original_office: string;
  original_priority: string;
  original_confidence: number;
  decision: string;
  corrected_category?: string | null;
  corrected_office?: string | null;
  corrected_priority?: string | null;
  override_reason?: string | null;
  reviewer_name: string;
  reviewer_role: string;
  model_version: string;
  approved_for_retraining: boolean;
  created_at: string;
}

export async function getComplaintHistory(id: string): Promise<ComplaintHistoryResponse> {
  if (USE_MOCKS) {
    await mockDelay();
    const found = useGrievanceStore.getState().complaints.find((c) => c.id.toUpperCase() === id.toUpperCase());
    return {
      complaint_id: id,
      current_stage: found?.status === "RESOLVED" ? "RESOLVED" : found?.status === "IN_PROGRESS" ? "IN_PROGRESS" : "AI_ANALYSED",
      coarse_status: found?.status ?? "OPEN",
      reopen_count: 0,
      events: [],
    };
  }
  return apiFetch<ComplaintHistoryResponse>(`/api/complaints/${encodeURIComponent(id)}/history`);
}

export async function assignComplaint(
  id: string,
  assignedTo: string,
  notes?: string
): Promise<{ lifecycle_stage: string; assigned_to: string }> {
  if (USE_MOCKS) {
    await mockDelay();
    return { lifecycle_stage: "ASSIGNED", assigned_to: assignedTo };
  }
  return apiFetch(`/api/complaints/${encodeURIComponent(id)}/assign`, {
    method: "POST",
    body: JSON.stringify({ assigned_to: assignedTo, notes }),
  });
}

export async function verifyComplaint(
  id: string,
  payload: { outcome: "VERIFIED" | "REJECTED_NEEDS_REWORK"; notes: string; clear_safety_flag?: boolean }
): Promise<{ lifecycle_stage: string; status: string; verification_outcome?: string }> {
  if (USE_MOCKS) {
    await mockDelay();
    return {
      lifecycle_stage: payload.outcome === "VERIFIED" ? "DEPARTMENT_VERIFIED" : "IN_PROGRESS",
      status: "IN_PROGRESS",
      verification_outcome: payload.outcome,
    };
  }
  return apiFetch(`/api/complaints/${encodeURIComponent(id)}/verify`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function confirmComplaintResolution(
  id: string,
  payload: { outcome: "CONFIRMED" | "UNRESOLVED" | "UNABLE_TO_CONFIRM"; notes?: string }
): Promise<{ lifecycle_stage: string; status: string; verification_outcome?: string }> {
  if (USE_MOCKS) {
    await mockDelay();
    return {
      lifecycle_stage: payload.outcome === "CONFIRMED" ? "RESOLVED" : payload.outcome,
      status: payload.outcome === "CONFIRMED" ? "RESOLVED" : "IN_PROGRESS",
      verification_outcome: payload.outcome,
    };
  }
  return apiFetch(`/api/complaints/${encodeURIComponent(id)}/confirm`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function reopenComplaint(
  id: string,
  reason: string
): Promise<{ lifecycle_stage: string; status: string; reopen_count: number }> {
  if (USE_MOCKS) {
    await mockDelay();
    return { lifecycle_stage: "REOPENED", status: "OPEN", reopen_count: 1 };
  }
  return apiFetch(`/api/complaints/${encodeURIComponent(id)}/reopen`, {
    method: "POST",
    body: JSON.stringify({ reason }),
  });
}

export async function getComplaintDuplicates(id: string): Promise<{ count: number; candidates: DuplicateCandidate[] }> {
  if (USE_MOCKS) {
    await mockDelay();
    return { count: 0, candidates: [] };
  }
  return apiFetch(`/api/complaints/${encodeURIComponent(id)}/duplicates`);
}

export async function getOutageClusters(): Promise<{ count: number; clusters: OutageClusterItem[] }> {
  if (USE_MOCKS) {
    await mockDelay();
    return { count: 0, clusters: [] };
  }
  return apiFetch("/api/intelligence/clusters");
}

export async function reviewOutageCluster(payload: {
  item_key: string;
  decision: "CONFIRMED" | "DISMISSED" | "NEEDS_FIELD_CHECK";
  notes?: string;
}): Promise<{ id: string; decision: string }> {
  if (USE_MOCKS) {
    await mockDelay();
    return { id: "MOCK-REV", decision: payload.decision };
  }
  return apiFetch("/api/intelligence/clusters/review", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getSlaSummary(): Promise<SlaSummaryResponse> {
  if (USE_MOCKS) {
    await mockDelay();
    const active = useGrievanceStore.getState().complaints.filter((c) => c.status !== "RESOLVED");
    return {
      disclaimer: "Illustrative mock SLA summary. Not an official commitment.",
      active_count: active.length,
      within_sla_count: active.filter((c) => c.sla_risk !== "HIGH").length,
      confirmed_breached_count: 0,
      approaching_deadline_count: active.filter((c) => c.sla_risk === "MEDIUM").length,
      predicted_high_risk_count: active.filter((c) => c.sla_risk === "HIGH").length,
    };
  }
  return apiFetch("/api/sla/summary");
}

export async function getOfficerFeedback(): Promise<{ notice: string; count: number; items: OfficerFeedbackItem[] }> {
  if (USE_MOCKS) {
    await mockDelay();
    return {
      notice: "Mock mode: switch to FastAPI backend to inspect persisted officer feedback.",
      count: 0,
      items: [],
    };
  }
  return apiFetch("/api/feedback");
}
