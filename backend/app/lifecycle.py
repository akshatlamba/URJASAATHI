"""
Complaint-to-Verified-Resolution lifecycle state machine & RBAC enforcement.

Key accountability rules:
- Field technicians CANNOT directly close a complaint to RESOLVED.
- Field completion -> FIELD_COMPLETED_PENDING_VERIFICATION.
- Department verification -> DEPARTMENT_VERIFIED (OPERATOR/ADMIN only).
- Consumer confirmation -> CONSUMER_CONFIRMED -> RESOLVED (separate from department verification).
- Unresolved / Unable-to-confirm complaints can be REOPENED without deleting history.
"""

from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from .models import ComplaintEventModel, ComplaintModel

LIFECYCLE_STAGES = (
    "OPEN",
    "AI_ANALYSED",
    "OFFICER_REVIEW",
    "ASSIGNED",
    "IN_PROGRESS",
    "FIELD_COMPLETED_PENDING_VERIFICATION",
    "DEPARTMENT_VERIFIED",
    "CONSUMER_CONFIRMED",
    "RESOLVED",
    "REOPENED",
    "UNRESOLVED",
    "UNABLE_TO_CONFIRM",
    "ESCALATED",
)

# Valid stage transitions (additive, auditable)
ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    "OPEN": {"AI_ANALYSED", "OFFICER_REVIEW", "ASSIGNED", "ESCALATED"},
    "AI_ANALYSED": {"OFFICER_REVIEW", "ASSIGNED", "ESCALATED"},
    "OFFICER_REVIEW": {"ASSIGNED", "IN_PROGRESS", "ESCALATED", "UNRESOLVED"},
    "ASSIGNED": {"IN_PROGRESS", "FIELD_COMPLETED_PENDING_VERIFICATION", "ESCALATED"},
    "IN_PROGRESS": {"FIELD_COMPLETED_PENDING_VERIFICATION", "ESCALATED", "UNRESOLVED"},
    "FIELD_COMPLETED_PENDING_VERIFICATION": {
        "DEPARTMENT_VERIFIED",
        "IN_PROGRESS",
        "UNRESOLVED",
        "REOPENED",
        "ESCALATED",
    },
    "DEPARTMENT_VERIFIED": {
        "CONSUMER_CONFIRMED",
        "UNABLE_TO_CONFIRM",
        "UNRESOLVED",
        "REOPENED",
        "RESOLVED",
    },
    "CONSUMER_CONFIRMED": {"RESOLVED"},
    "UNABLE_TO_CONFIRM": {"RESOLVED", "REOPENED", "OFFICER_REVIEW", "ESCALATED"},
    "UNRESOLVED": {"REOPENED", "OFFICER_REVIEW", "ASSIGNED", "ESCALATED"},
    "REOPENED": {"OFFICER_REVIEW", "ASSIGNED", "IN_PROGRESS", "ESCALATED"},
    "ESCALATED": {"OFFICER_REVIEW", "ASSIGNED", "IN_PROGRESS", "FIELD_COMPLETED_PENDING_VERIFICATION"},
    "RESOLVED": {"REOPENED"},
}

# Which roles may perform transitions INTO a target stage
STAGE_ROLE_PERMISSIONS: dict[str, set[str]] = {
    "AI_ANALYSED": {"OPERATOR", "ADMIN", "SYSTEM"},
    "OFFICER_REVIEW": {"OPERATOR", "ADMIN"},
    "ASSIGNED": {"OPERATOR", "ADMIN"},
    "IN_PROGRESS": {"TECHNICIAN", "OPERATOR", "ADMIN"},
    "FIELD_COMPLETED_PENDING_VERIFICATION": {"TECHNICIAN", "ADMIN"},
    "DEPARTMENT_VERIFIED": {"OPERATOR", "ADMIN"},
    "CONSUMER_CONFIRMED": {"CONSUMER", "OPERATOR", "ADMIN"},
    "UNABLE_TO_CONFIRM": {"CONSUMER", "OPERATOR", "ADMIN"},
    "UNRESOLVED": {"CONSUMER", "OPERATOR", "ADMIN"},
    "REOPENED": {"CONSUMER", "OPERATOR", "ADMIN"},
    "ESCALATED": {"OPERATOR", "ADMIN"},
    "RESOLVED": {"OPERATOR", "ADMIN", "CONSUMER"},
}


def coarse_status_for_stage(stage: str) -> str:
    """Keep legacy coarse `status` (OPEN | IN_PROGRESS | RESOLVED) synced for existing UI."""
    if stage in {"OPEN", "AI_ANALYSED", "REOPENED"}:
        return "OPEN"
    if stage in {"RESOLVED", "CONSUMER_CONFIRMED"}:
        return "RESOLVED"
    return "IN_PROGRESS"


def can_transition(from_stage: str, to_stage: str, actor_role: str) -> tuple[bool, str | None]:
    if to_stage not in ALLOWED_TRANSITIONS.get(from_stage, set()):
        return False, f"Invalid transition from {from_stage} to {to_stage}."
    allowed_roles = STAGE_ROLE_PERMISSIONS.get(to_stage, set())
    if actor_role not in allowed_roles:
        return False, f"Role '{actor_role}' is not permitted to transition a complaint to {to_stage}."
    return True, None


def record_lifecycle_event(
    db: Session,
    complaint: ComplaintModel,
    to_stage: str,
    actor_name: str,
    actor_role: str,
    actor_id: str | None = None,
    notes: str | None = None,
    evidence_ref: str | None = None,
    verification_outcome: str | None = None,
    sync_status: bool = True,
) -> ComplaintEventModel:
    from_stage = complaint.lifecycle_stage
    complaint.lifecycle_stage = to_stage
    if to_stage == "REOPENED":
        complaint.reopen_count = int(complaint.reopen_count or 0) + 1
    if verification_outcome:
        complaint.verification_outcome = verification_outcome
    if sync_status:
        complaint.status = coarse_status_for_stage(to_stage)

    event = ComplaintEventModel(
        id=f"EVT-{uuid.uuid4().hex[:12].upper()}",
        complaint_id=complaint.id,
        from_stage=from_stage,
        to_stage=to_stage,
        actor_id=actor_id,
        actor_name=actor_name,
        actor_role=actor_role,
        notes=notes,
        evidence_ref=evidence_ref,
        verification_outcome=verification_outcome,
        created_at=datetime.now(timezone.utc),
    )
    db.add(event)
    return event
