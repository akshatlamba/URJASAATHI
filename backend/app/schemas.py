from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

Role = Literal["CONSUMER", "OPERATOR", "ADMIN", "TECHNICIAN"]
Priority = Literal["URGENT", "HIGH", "NORMAL"]
Status = Literal["OPEN", "IN_PROGRESS", "RESOLVED"]
Category = Literal["SUPPLY", "BILLING", "METER", "SAFETY"]
SlaRisk = Literal["LOW", "MEDIUM", "HIGH"]
ReviewAction = Literal["ACCEPT", "CORRECT", "ESCALATE"]
FinalDecision = Literal["Accepted", "Corrected", "Escalated"]


class UserSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    email: str
    role: Role
    office: str | None = None
    consumer_account: str | None = None


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=1, max_length=160)
    password: str = Field(..., min_length=1, max_length=128)
    role: Role = "OPERATOR"


class SessionResponse(BaseModel):
    user: UserSchema
    token: str
    expires_at: str


class ReasonSchema(BaseModel):
    feature: str
    contribution: float


class ComplaintLocationSchema(BaseModel):
    lat: float
    lng: float
    label: str


class ComplaintSchema(BaseModel):
    id: str
    text: str
    consumer_account: str
    submitted_at: str
    status: Status
    category: Category
    recommended_office: str
    predicted_hours: float
    sla_limit_hours: float
    sla_risk: SlaRisk
    priority: Priority
    confidence: float
    needs_review: bool
    safety_flag: bool
    reasons: list[ReasonSchema]
    location: ComplaintLocationSchema | None = None
    consumer_name: str | None = None
    feeder: str | None = None
    safety_rule: str | None = None
    photo_url: str | None = None
    nearest_unit: str | None = None
    distance_km: float | None = None
    eta_mins: int | None = None
    # Additive Stage 2 metadata (optional for full backward compatibility)
    lifecycle_stage: str | None = None
    original_text: str | None = None
    original_language: str | None = None
    ai_original_category: str | None = None
    ai_original_office: str | None = None
    ai_original_priority: str | None = None
    ai_original_confidence: float | None = None
    ai_original_hours: float | None = None
    ai_subtype: str | None = None
    breach_probability: float | None = None
    auto_route_eligible: bool | None = None
    assigned_to: str | None = None
    assigned_by: str | None = None
    reopen_count: int | None = None
    verification_outcome: str | None = None
    estimate_disclaimer: str | None = None


class SubmitComplaintRequest(BaseModel):
    text: str = Field(..., min_length=3, max_length=2000)
    consumer_account: str = Field(..., min_length=4, max_length=40)
    category_hint: Category | None = None
    phone: str | None = Field(default=None, max_length=32)
    location: ComplaintLocationSchema | None = None
    photo_count: int = Field(default=0, ge=0, le=3)
    photo_url: str | None = Field(default=None, max_length=512)
    original_language: str | None = Field(default="en", max_length=16)


class ReviewDecisionRequest(BaseModel):
    complaint_id: str | None = None
    action: ReviewAction
    category: Category | None = None
    office: str | None = Field(default=None, max_length=120)
    priority: Priority | None = None
    comment: str | None = Field(default=None, max_length=1000)


class FalseAlarmRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)


class OfficeResolutionMetric(BaseModel):
    office: str
    avg_hours: float
    sla_limit_hours: float
    breach: bool
    count: int


class DailyVolumePoint(BaseModel):
    day: str
    count: int


class SlowCategoryItem(BaseModel):
    label: str
    avg_hours: float
    breach: bool


class DashboardStatsSchema(BaseModel):
    total_count: int
    open_count: int
    in_progress_count: int
    resolved_count: int
    needs_review_count: int
    sla_at_risk_count: int
    safety_alerts_count: int
    sla_compliance_pct: float
    sla_breach_pct: float
    by_category: dict[Category, int]
    by_status: dict[Status, int]
    by_priority: dict[Priority, int]
    office_metrics: list[OfficeResolutionMetric]
    daily_volume: list[DailyVolumePoint]
    slow_categories: list[SlowCategoryItem]


class ModelComparisonItem(BaseModel):
    name: str
    macro_f1: float
    active: bool = False


class PredictedVsActualPoint(BaseModel):
    period: str
    predicted_hours: float
    actual_hours: float


class ConfusionMatrixSchema(BaseModel):
    labels: list[Category]
    matrix: list[list[int]]


class CalibrationPoint(BaseModel):
    mean_predicted: float
    fraction_positive: float


class ModelMetricsSchema(BaseModel):
    model_version: str
    dataset_version: str
    last_trained: str
    confidence_threshold: float
    macro_f1: float
    safety_recall: float
    time_mae_hours: float
    override_rate_pct: float
    missed_urgent_count: int
    model_comparison: list[ModelComparisonItem]
    predicted_vs_actual: list[PredictedVsActualPoint]
    confusion_matrix: ConfusionMatrixSchema
    calibration_curve: list[CalibrationPoint]


class ThresholdUpdateRequest(BaseModel):
    confidence_threshold: float = Field(..., ge=0.50, le=0.90)


class AuditLogEntrySchema(BaseModel):
    id: str
    complaint_id: str
    timestamp: str
    ai_prediction: str
    model_version: str
    reviewer: str
    final_decision: FinalDecision
    changed: bool
    before: str
    after: str
    comment: str | None = None
