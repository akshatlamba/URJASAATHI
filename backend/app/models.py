from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from .database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class UserModel(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(160), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(256), nullable=False)
    role: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    office: Mapped[str | None] = mapped_column(String(120), nullable=True)
    consumer_account: Mapped[str | None] = mapped_column(String(40), index=True, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class ComplaintModel(Base):
    __tablename__ = "complaints"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    seq_number: Mapped[int] = mapped_column(Integer, unique=True, index=True, nullable=False)
    text: Mapped[str] = mapped_column(Text, nullable=False)
    consumer_account: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    consumer_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(32), nullable=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, default=_utcnow, nullable=False)

    # Backward-compatible coarse status: OPEN | IN_PROGRESS | RESOLVED
    status: Mapped[str] = mapped_column(String(24), index=True, nullable=False, default="OPEN")
    category: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    recommended_office: Mapped[str] = mapped_column(String(120), index=True, nullable=False)

    predicted_hours: Mapped[float] = mapped_column(Float, nullable=False)
    sla_limit_hours: Mapped[float] = mapped_column(Float, nullable=False)
    sla_risk: Mapped[str] = mapped_column(String(16), index=True, nullable=False)
    priority: Mapped[str] = mapped_column(String(16), index=True, nullable=False)

    confidence: Mapped[float] = mapped_column(Float, nullable=False)
    needs_review: Mapped[bool] = mapped_column(Boolean, index=True, default=False, nullable=False)
    safety_flag: Mapped[bool] = mapped_column(Boolean, index=True, default=False, nullable=False)

    reasons: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    location: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)

    feeder: Mapped[str | None] = mapped_column(String(120), nullable=True)
    safety_rule: Mapped[str | None] = mapped_column(String(256), nullable=True)
    photo_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    photo_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    nearest_unit: Mapped[str | None] = mapped_column(String(120), nullable=True)
    distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    eta_mins: Mapped[int | None] = mapped_column(Integer, nullable=True)

    model_version: Mapped[str] = mapped_column(String(32), default="v2.5-calibrated", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)

    # Additive Stage 2 lifecycle, explainability, multilingual & AI-snapshot columns
    lifecycle_stage: Mapped[str] = mapped_column(String(48), index=True, default="OPEN", nullable=False)
    original_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    original_language: Mapped[str] = mapped_column(String(16), default="en", nullable=False)
    ai_original_category: Mapped[str | None] = mapped_column(String(24), nullable=True)
    ai_original_office: Mapped[str | None] = mapped_column(String(120), nullable=True)
    ai_original_priority: Mapped[str | None] = mapped_column(String(16), nullable=True)
    ai_original_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    ai_original_hours: Mapped[float | None] = mapped_column(Float, nullable=True)
    ai_subtype: Mapped[str | None] = mapped_column(String(64), nullable=True)
    breach_probability: Mapped[float | None] = mapped_column(Float, nullable=True)
    auto_route_eligible: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    assigned_to: Mapped[str | None] = mapped_column(String(120), nullable=True)
    assigned_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    reopen_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    verification_outcome: Mapped[str | None] = mapped_column(String(48), nullable=True)


class AuditLogModel(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    seq_number: Mapped[int] = mapped_column(Integer, unique=True, index=True, nullable=False)
    complaint_id: Mapped[str] = mapped_column(String(32), index=True, nullable=False)
    timestamp: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True, nullable=False)
    ai_prediction: Mapped[str] = mapped_column(String(128), nullable=False)
    model_version: Mapped[str] = mapped_column(String(32), nullable=False)
    reviewer: Mapped[str] = mapped_column(String(120), nullable=False)
    final_decision: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    changed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    before: Mapped[str] = mapped_column(Text, nullable=False)
    after: Mapped[str] = mapped_column(Text, nullable=False)
    comment: Mapped[str | None] = mapped_column(Text, nullable=True)


class ComplaintEventModel(Base):
    """Immutable lifecycle transition history for every complaint."""

    __tablename__ = "complaint_events"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    complaint_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("complaints.id", ondelete="CASCADE"), index=True, nullable=False
    )
    from_stage: Mapped[str | None] = mapped_column(String(48), nullable=True)
    to_stage: Mapped[str] = mapped_column(String(48), index=True, nullable=False)
    actor_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    actor_name: Mapped[str] = mapped_column(String(120), nullable=False)
    actor_role: Mapped[str] = mapped_column(String(24), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    evidence_ref: Mapped[str | None] = mapped_column(String(512), nullable=True)
    verification_outcome: Mapped[str | None] = mapped_column(String(48), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True, nullable=False)


class ComplaintEvidenceModel(Base):
    """Linked evidence records across filing, field completion, verification, and reopening."""

    __tablename__ = "complaint_evidence"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    complaint_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("complaints.id", ondelete="CASCADE"), index=True, nullable=False
    )
    url: Mapped[str] = mapped_column(String(512), nullable=False)
    filename: Mapped[str | None] = mapped_column(String(160), nullable=True)
    content_type: Mapped[str | None] = mapped_column(String(64), nullable=True)
    size_bytes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    evidence_kind: Mapped[str] = mapped_column(String(40), nullable=False, default="CONSUMER_FILING")
    lifecycle_stage: Mapped[str] = mapped_column(String(48), nullable=False, default="OPEN")
    uploaded_by: Mapped[str] = mapped_column(String(120), nullable=False)
    uploaded_role: Mapped[str] = mapped_column(String(24), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True, nullable=False)


class OfficerFeedbackModel(Base):
    """Safe structured feedback for future reviewed retraining (NEVER auto-retrains)."""

    __tablename__ = "officer_feedback"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    complaint_id: Mapped[str] = mapped_column(
        String(32), ForeignKey("complaints.id", ondelete="CASCADE"), index=True, nullable=False
    )
    original_category: Mapped[str] = mapped_column(String(24), nullable=False)
    original_office: Mapped[str] = mapped_column(String(120), nullable=False)
    original_priority: Mapped[str] = mapped_column(String(16), nullable=False)
    original_confidence: Mapped[float] = mapped_column(Float, nullable=False)
    decision: Mapped[str] = mapped_column(String(24), index=True, nullable=False)
    corrected_category: Mapped[str | None] = mapped_column(String(24), nullable=True)
    corrected_office: Mapped[str | None] = mapped_column(String(120), nullable=True)
    corrected_priority: Mapped[str | None] = mapped_column(String(16), nullable=True)
    override_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewer_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    reviewer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    reviewer_role: Mapped[str] = mapped_column(String(24), nullable=False)
    model_version: Mapped[str] = mapped_column(String(32), nullable=False)
    approved_for_retraining: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True, nullable=False)


class IntelligenceReviewModel(Base):
    """Officer review log for statistical duplicate candidates and outage clusters."""

    __tablename__ = "intelligence_reviews"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    item_type: Mapped[str] = mapped_column(String(24), index=True, nullable=False)  # DUPLICATE | CLUSTER
    item_key: Mapped[str] = mapped_column(String(160), index=True, nullable=False)
    decision: Mapped[str] = mapped_column(String(32), nullable=False)  # CONFIRMED | DISMISSED | NEEDS_FIELD_CHECK
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewer_name: Mapped[str] = mapped_column(String(120), nullable=False)
    reviewer_role: Mapped[str] = mapped_column(String(24), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True, nullable=False)


class SystemSettingModel(Base):
    __tablename__ = "system_settings"

    key: Mapped[str] = mapped_column(String(64), primary_key=True)
    value: Mapped[str] = mapped_column(String(256), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False)
