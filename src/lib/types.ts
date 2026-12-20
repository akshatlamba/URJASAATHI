export type Role = "CONSUMER" | "OPERATOR" | "ADMIN" | "TECHNICIAN";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  office?: string;
  consumer_account?: string;
}

export interface Session {
  user: User;
  token: string;
  expires_at: string;
}

export type Priority = "URGENT" | "HIGH" | "NORMAL";
export type Status = "OPEN" | "IN_PROGRESS" | "RESOLVED";
export type Category = "SUPPLY" | "BILLING" | "METER" | "SAFETY";
export type SlaRisk = "LOW" | "MEDIUM" | "HIGH";

export interface Reason {
  feature: string;
  contribution: number;
}

export interface ComplaintLocation {
  lat: number;
  lng: number;
  label: string;
}

export interface Complaint {
  id: string;
  text: string;
  consumer_account: string;
  submitted_at: string;
  status: Status;
  category: Category;
  recommended_office: string;
  predicted_hours: number;
  sla_limit_hours: number;
  sla_risk: SlaRisk;
  priority: Priority;
  confidence: number;
  needs_review: boolean;
  safety_flag: boolean;
  reasons: Reason[];
  location?: ComplaintLocation;
  /* Optional UI enrichment fields (graceful fallback if omitted by API) */
  consumer_name?: string;
  feeder?: string;
  safety_rule?: string;
  photo_url?: string;
  nearest_unit?: string;
  distance_km?: number;
  eta_mins?: number;
  timeline?: TimelineEvent[];
}

export interface TimelineEvent {
  step: number;
  label: string;
  label_hi?: string;
  timestamp?: string;
  state: "completed" | "current" | "pending";
  detail?: string;
}

export interface ReviewDecision {
  complaint_id: string;
  action: "ACCEPT" | "CORRECT" | "ESCALATE";
  category?: Category;
  office?: string;
  priority?: Priority;
  comment?: string;
}

/* Unified Design System: Outage Map, Interruptions & Field App contracts */

export interface PlannedInterruption {
  id: string;
  title: string;
  area: string;
  feeder: string;
  date: string;
  time_window: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  reason: string;
  affected_consumers: number;
}

export interface OutageZone {
  id: string;
  area: string;
  feeder: string;
  lat: number;
  lng: number;
  radius_m: number;
  status: "OUTAGE" | "SAFETY_ALERT" | "PLANNED";
  affected_consumers: number;
  eta_restore: string;
}

export interface ServiceNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  severity: "URGENT" | "INFO" | "RESOLVED";
  read: boolean;
}

export interface CompleteTaskPayload {
  notes: string;
  proof_photo_url?: string;
  checklist_completed: string[];
}

/* Supporting API request/response contracts */

export interface SubmitComplaintPayload {
  text: string;
  consumer_account: string;
  category_hint?: Category;
  phone?: string;
  location?: ComplaintLocation;
  photo_count?: number;
  photo_url?: string;
}

export interface ComplaintFilters {
  status?: Status | "ALL";
  category?: Category | "ALL";
  priority?: Priority | "ALL";
  safety_only?: boolean;
  needs_review_only?: boolean;
  office?: string;
  search?: string;
}

export interface OfficeResolutionMetric {
  office: string;
  avg_hours: number;
  sla_limit_hours: number;
  breach: boolean;
  count: number;
}

export interface DashboardStats {
  total_count: number;
  open_count: number;
  in_progress_count: number;
  resolved_count: number;
  needs_review_count: number;
  sla_at_risk_count: number;
  safety_alerts_count: number;
  sla_compliance_pct: number;
  sla_breach_pct: number;
  by_category: Record<Category, number>;
  by_status: Record<Status, number>;
  by_priority: Record<Priority, number>;
  office_metrics: OfficeResolutionMetric[];
  daily_volume: Array<{ day: string; count: number }>;
  slow_categories: Array<{
    label: string;
    avg_hours: number;
    breach: boolean;
  }>;
}

export interface ModelMetrics {
  model_version: string;
  dataset_version: string;
  last_trained: string;
  confidence_threshold: number;
  macro_f1: number;
  safety_recall: number;
  time_mae_hours: number;
  override_rate_pct: number;
  missed_urgent_count: number;
  model_comparison: Array<{
    name: string;
    macro_f1: number;
    active?: boolean;
  }>;
  predicted_vs_actual: Array<{
    period: string;
    predicted_hours: number;
    actual_hours: number;
  }>;
  confusion_matrix: {
    labels: Category[];
    matrix: number[][];
  };
  calibration_curve: Array<{
    mean_predicted: number;
    fraction_positive: number;
  }>;
}

export interface AuditLogEntry {
  id: string;
  complaint_id: string;
  timestamp: string;
  ai_prediction: string;
  model_version: string;
  reviewer: string;
  final_decision: "Accepted" | "Corrected" | "Escalated";
  changed: boolean;
  before: string;
  after: string;
  comment?: string;
}

/* Unified Design System: Outage Map, Interruptions & Field App contracts */

export interface PlannedInterruption {
  id: string;
  title: string;
  area: string;
  feeder: string;
  date: string;
  time_window: string;
  status: "SCHEDULED" | "IN_PROGRESS" | "COMPLETED";
  reason: string;
  affected_consumers: number;
}

export interface OutageZone {
  id: string;
  area: string;
  feeder: string;
  lat: number;
  lng: number;
  radius_m: number;
  status: "OUTAGE" | "SAFETY_ALERT" | "PLANNED";
  affected_consumers: number;
  eta_restore: string;
}

export interface ServiceNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  severity: "URGENT" | "INFO" | "RESOLVED";
  read: boolean;
}

export interface CompleteTaskPayload {
  notes: string;
  proof_photo_url?: string;
  checklist_completed: string[];
}
