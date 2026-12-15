import type {
  AuditLogEntry,
  Complaint,
  ComplaintFilters,
  DashboardStats,
  ModelMetrics,
  ReviewDecision,
  SubmitComplaintPayload,
} from "./types";
import { deriveDashboardStats, INITIAL_MODEL_METRICS } from "./mocks";
import { sortComplaints } from "./sorting";
import { useGrievanceStore } from "./store";

export const USE_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS !== "false";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") || "http://localhost:8000";

function mockDelay(): Promise<void> {
  const ms = 320 + Math.floor(Math.random() * 240); // 320-560ms artificial delay
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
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
