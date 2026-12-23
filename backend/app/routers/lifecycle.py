from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..lifecycle import can_transition, record_lifecycle_event
from ..models import ComplaintEventModel, ComplaintEvidenceModel, ComplaintModel
from ..security import require_roles

router = APIRouter(prefix="/api/complaints", tags=["lifecycle"])


class TransitionRequest(BaseModel):
    to_stage: str = Field(..., min_length=3, max_length=48)
    notes: str | None = Field(default=None, max_length=1000)
    evidence_ref: str | None = Field(default=None, max_length=512)
    verification_outcome: str | None = Field(default=None, max_length=48)


class AssignRequest(BaseModel):
    assigned_to: str = Field(..., min_length=2, max_length=120)
    notes: str | None = Field(default=None, max_length=500)


class VerifyRequest(BaseModel):
    outcome: Literal["VERIFIED", "REJECTED_NEEDS_REWORK"] = "VERIFIED"
    notes: str = Field(..., min_length=3, max_length=1000)
    evidence_ref: str | None = Field(default=None, max_length=512)
    clear_safety_flag: bool = False


class ConsumerConfirmRequest(BaseModel):
    outcome: Literal["CONFIRMED", "UNRESOLVED", "UNABLE_TO_CONFIRM"]
    notes: str | None = Field(default=None, max_length=1000)
    evidence_ref: str | None = Field(default=None, max_length=512)


class ReopenRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=1000)
    evidence_ref: str | None = Field(default=None, max_length=512)


class EscalateRequest(BaseModel):
    reason: str = Field(..., min_length=3, max_length=1000)
    office: str | None = Field(default=None, max_length=120)


class AddEvidenceRequest(BaseModel):
    url: str = Field(..., min_length=4, max_length=512)
    filename: str | None = Field(default=None, max_length=160)
    content_type: str | None = Field(default=None, max_length=64)
    size_bytes: int | None = Field(default=None, ge=0, le=10_485_760)
    evidence_kind: Literal[
        "CONSUMER_FILING",
        "FIELD_COMPLETION",
        "DEPT_VERIFICATION",
        "CONSUMER_CONFIRMATION",
    ] = "CONSUMER_FILING"
    notes: str | None = Field(default=None, max_length=500)


def _get_complaint_or_404(db: Session, complaint_id: str) -> ComplaintModel:
    record = db.scalar(
        select(ComplaintModel).where(func.upper(ComplaintModel.id) == complaint_id.upper())
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint {complaint_id} not found.",
        )
    return record


def _check_consumer_ownership(record: ComplaintModel, token_payload: dict[str, Any]) -> None:
    if token_payload.get("role") != "CONSUMER":
        return
    acct = str(token_payload.get("consumer_account") or "").replace(" ", "")
    rec_acct = str(record.consumer_account or "").replace(" ", "")
    if not acct or acct != rec_acct:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Consumers may only update or confirm their own complaints.",
        )


def _event_dict(e: ComplaintEventModel) -> dict[str, Any]:
    return {
        "id": e.id,
        "complaint_id": e.complaint_id,
        "from_stage": e.from_stage,
        "to_stage": e.to_stage,
        "actor_name": e.actor_name,
        "actor_role": e.actor_role,
        "notes": e.notes,
        "evidence_ref": e.evidence_ref,
        "verification_outcome": e.verification_outcome,
        "created_at": e.created_at.isoformat() if isinstance(e.created_at, datetime) else str(e.created_at),
    }


@router.get("/{complaint_id}/history")
def get_complaint_history(
    complaint_id: str,
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    record = _get_complaint_or_404(db, complaint_id)
    events = db.scalars(
        select(ComplaintEventModel)
        .where(ComplaintEventModel.complaint_id == record.id)
        .order_by(ComplaintEventModel.created_at.asc())
    ).all()
    return {
        "complaint_id": record.id,
        "current_stage": record.lifecycle_stage,
        "coarse_status": record.status,
        "reopen_count": record.reopen_count,
        "verification_outcome": record.verification_outcome,
        "events": [_event_dict(e) for e in events],
    }


@router.post("/{complaint_id}/transition")
def transition_complaint(
    complaint_id: str,
    payload: TransitionRequest,
    token_payload: dict[str, Any] = Depends(require_roles("CONSUMER", "TECHNICIAN", "OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    record = _get_complaint_or_404(db, complaint_id)
    _check_consumer_ownership(record, token_payload)
    role = str(token_payload.get("role", ""))
    target_stage = payload.to_stage.strip().upper()
    ok, err = can_transition(record.lifecycle_stage, target_stage, role)
    if not ok:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=err)

    evt = record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage=target_stage,
        actor_id=str(token_payload.get("sub")),
        actor_name=str(token_payload.get("name", "User")),
        actor_role=role,
        notes=payload.notes,
        evidence_ref=payload.evidence_ref,
        verification_outcome=payload.verification_outcome,
    )
    db.commit()
    return {"complaint_id": record.id, "lifecycle_stage": record.lifecycle_stage, "status": record.status, "event": _event_dict(evt)}


@router.post("/{complaint_id}/assign")
def assign_complaint(
    complaint_id: str,
    payload: AssignRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    record = _get_complaint_or_404(db, complaint_id)
    actor_name = str(token_payload.get("name", "Operator"))
    record.assigned_to = payload.assigned_to.strip()
    record.assigned_by = actor_name
    evt = record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage="ASSIGNED",
        actor_id=str(token_payload.get("sub")),
        actor_name=actor_name,
        actor_role=str(token_payload.get("role", "OPERATOR")),
        notes=payload.notes or f"Assigned to {record.assigned_to}",
    )
    db.commit()
    return {"complaint_id": record.id, "assigned_to": record.assigned_to, "lifecycle_stage": record.lifecycle_stage, "status": record.status, "event": _event_dict(evt)}


@router.post("/{complaint_id}/verify")
def department_verify_complaint(
    complaint_id: str,
    payload: VerifyRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Separate department verification step AFTER field completion (never auto-closed by technician)."""
    record = _get_complaint_or_404(db, complaint_id)
    if record.lifecycle_stage not in {"FIELD_COMPLETED_PENDING_VERIFICATION", "IN_PROGRESS", "ESCALATED"}:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot verify complaint in stage '{record.lifecycle_stage}'. "
                "Field work must be completed and pending verification first."
            ),
        )
    target_stage = "DEPARTMENT_VERIFIED" if payload.outcome == "VERIFIED" else "IN_PROGRESS"
    if payload.outcome == "VERIFIED" and payload.clear_safety_flag:
        record.safety_flag = False
        record.needs_review = False

    evt = record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage=target_stage,
        actor_id=str(token_payload.get("sub")),
        actor_name=str(token_payload.get("name", "Operator")),
        actor_role=str(token_payload.get("role", "OPERATOR")),
        notes=payload.notes.strip(),
        evidence_ref=payload.evidence_ref,
        verification_outcome=payload.outcome,
    )
    db.commit()
    return {
        "complaint_id": record.id,
        "lifecycle_stage": record.lifecycle_stage,
        "status": record.status,
        "verification_outcome": record.verification_outcome,
        "safety_flag": record.safety_flag,
        "event": _event_dict(evt),
    }


@router.post("/{complaint_id}/confirm")
def consumer_confirm_complaint(
    complaint_id: str,
    payload: ConsumerConfirmRequest,
    token_payload: dict[str, Any] = Depends(require_roles("CONSUMER", "OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Separate consumer confirmation step AFTER department verification."""
    record = _get_complaint_or_404(db, complaint_id)
    _check_consumer_ownership(record, token_payload)
    if record.lifecycle_stage != "DEPARTMENT_VERIFIED":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Consumer confirmation requires stage DEPARTMENT_VERIFIED "
                f"(current: {record.lifecycle_stage})."
            ),
        )

    actor_id = str(token_payload.get("sub"))
    actor_name = str(token_payload.get("name", "User"))
    actor_role = str(token_payload.get("role", "CONSUMER"))

    if payload.outcome == "CONFIRMED":
        record_lifecycle_event(
            db=db,
            complaint=record,
            to_stage="CONSUMER_CONFIRMED",
            actor_id=actor_id,
            actor_name=actor_name,
            actor_role=actor_role,
            notes=payload.notes or "Consumer confirmed resolution.",
            evidence_ref=payload.evidence_ref,
            verification_outcome="CONSUMER_CONFIRMED",
        )
        final_evt = record_lifecycle_event(
            db=db,
            complaint=record,
            to_stage="RESOLVED",
            actor_id=actor_id,
            actor_name=actor_name,
            actor_role=actor_role,
            notes="Complaint closed following department verification and consumer confirmation.",
            verification_outcome="VERIFIED_AND_CONFIRMED",
        )
    else:
        final_evt = record_lifecycle_event(
            db=db,
            complaint=record,
            to_stage=payload.outcome,
            actor_id=actor_id,
            actor_name=actor_name,
            actor_role=actor_role,
            notes=payload.notes or f"Consumer reported outcome: {payload.outcome}.",
            evidence_ref=payload.evidence_ref,
            verification_outcome=payload.outcome,
        )
    db.commit()
    return {
        "complaint_id": record.id,
        "lifecycle_stage": record.lifecycle_stage,
        "status": record.status,
        "verification_outcome": record.verification_outcome,
        "event": _event_dict(final_evt),
    }


@router.post("/{complaint_id}/reopen")
def reopen_complaint(
    complaint_id: str,
    payload: ReopenRequest,
    token_payload: dict[str, Any] = Depends(require_roles("CONSUMER", "OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Authorized reopening preserving all earlier decisions and history."""
    record = _get_complaint_or_404(db, complaint_id)
    _check_consumer_ownership(record, token_payload)
    if record.lifecycle_stage not in {
        "RESOLVED",
        "DEPARTMENT_VERIFIED",
        "UNRESOLVED",
        "UNABLE_TO_CONFIRM",
        "FIELD_COMPLETED_PENDING_VERIFICATION",
    }:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Complaint in stage '{record.lifecycle_stage}' cannot be reopened.",
        )

    record.needs_review = True
    evt = record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage="REOPENED",
        actor_id=str(token_payload.get("sub")),
        actor_name=str(token_payload.get("name", "User")),
        actor_role=str(token_payload.get("role", "CONSUMER")),
        notes=payload.reason.strip(),
        evidence_ref=payload.evidence_ref,
        verification_outcome="REOPENED",
    )
    db.commit()
    return {
        "complaint_id": record.id,
        "lifecycle_stage": record.lifecycle_stage,
        "status": record.status,
        "reopen_count": record.reopen_count,
        "event": _event_dict(evt),
    }


@router.post("/{complaint_id}/escalate")
def escalate_complaint(
    complaint_id: str,
    payload: EscalateRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    record = _get_complaint_or_404(db, complaint_id)
    record.priority = "URGENT"
    record.sla_risk = "HIGH"
    if payload.office:
        record.recommended_office = payload.office.strip()
    evt = record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage="ESCALATED",
        actor_id=str(token_payload.get("sub")),
        actor_name=str(token_payload.get("name", "Operator")),
        actor_role=str(token_payload.get("role", "OPERATOR")),
        notes=payload.reason.strip(),
    )
    db.commit()
    return {
        "complaint_id": record.id,
        "lifecycle_stage": record.lifecycle_stage,
        "status": record.status,
        "priority": record.priority,
        "event": _event_dict(evt),
    }


@router.get("/{complaint_id}/evidence")
def list_complaint_evidence(
    complaint_id: str,
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    record = _get_complaint_or_404(db, complaint_id)
    rows = db.scalars(
        select(ComplaintEvidenceModel)
        .where(ComplaintEvidenceModel.complaint_id == record.id)
        .order_by(ComplaintEvidenceModel.created_at.desc())
    ).all()
    return [
        {
            "id": ev.id,
            "complaint_id": ev.complaint_id,
            "url": ev.url,
            "filename": ev.filename,
            "content_type": ev.content_type,
            "size_bytes": ev.size_bytes,
            "evidence_kind": ev.evidence_kind,
            "lifecycle_stage": ev.lifecycle_stage,
            "uploaded_by": ev.uploaded_by,
            "uploaded_role": ev.uploaded_role,
            "notes": ev.notes,
            "created_at": ev.created_at.isoformat() if isinstance(ev.created_at, datetime) else str(ev.created_at),
        }
        for ev in rows
    ]


@router.post("/{complaint_id}/evidence", status_code=status.HTTP_201_CREATED)
def attach_complaint_evidence(
    complaint_id: str,
    payload: AddEvidenceRequest,
    token_payload: dict[str, Any] = Depends(require_roles("CONSUMER", "TECHNICIAN", "OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    record = _get_complaint_or_404(db, complaint_id)
    _check_consumer_ownership(record, token_payload)
    ev = ComplaintEvidenceModel(
        id=f"EVD-{uuid.uuid4().hex[:12].upper()}",
        complaint_id=record.id,
        url=payload.url.strip(),
        filename=payload.filename,
        content_type=payload.content_type,
        size_bytes=payload.size_bytes,
        evidence_kind=payload.evidence_kind,
        lifecycle_stage=record.lifecycle_stage,
        uploaded_by=str(token_payload.get("name", "User")),
        uploaded_role=str(token_payload.get("role", "CONSUMER")),
        notes=payload.notes,
        created_at=datetime.now(timezone.utc),
    )
    record.photo_count = max(int(record.photo_count or 0), 0) + 1
    if not record.photo_url:
        record.photo_url = ev.url
    db.add(ev)
    db.commit()
    return {
        "id": ev.id,
        "complaint_id": ev.complaint_id,
        "url": ev.url,
        "evidence_kind": ev.evidence_kind,
        "lifecycle_stage": ev.lifecycle_stage,
        "uploaded_by": ev.uploaded_by,
        "uploaded_role": ev.uploaded_role,
        "created_at": ev.created_at.isoformat(),
    }
