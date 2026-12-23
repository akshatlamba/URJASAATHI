from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, Header, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..lifecycle import record_lifecycle_event
from ..ml.predictor import load_sla_config, predict_complaint
from ..models import (
    AuditLogModel,
    ComplaintEvidenceModel,
    ComplaintModel,
    OfficerFeedbackModel,
    SystemSettingModel,
)
import uuid
from ..schemas import (
    Category,
    ComplaintLocationSchema,
    ComplaintSchema,
    FalseAlarmRequest,
    Priority,
    ReasonSchema,
    ReviewDecisionRequest,
    SlaRisk,
    Status,
    SubmitComplaintRequest,
)
from ..security import require_roles

router = APIRouter(prefix="/api", tags=["complaints"])

_SLA_RISK_RANK: dict[str, int] = {"HIGH": 3, "MEDIUM": 2, "LOW": 1}
_IST = timezone(timedelta(hours=5, minutes=30))
_CATEGORY_LABELS: dict[str, str] = {
    "SAFETY": "Electrical safety hazard",
    "SUPPLY": "No supply",
    "METER": "Meter problem",
    "BILLING": "Billing issue",
}


def _format_ist_label(dt: datetime) -> str:
    ist_dt = dt.astimezone(_IST) if dt.tzinfo else dt.replace(tzinfo=timezone.utc).astimezone(_IST)
    return ist_dt.strftime("%d %b, %H:%M IST")


def _get_threshold(db: Session) -> float:
    setting = db.get(SystemSettingModel, "confidence_threshold")
    if setting is None:
        return settings.default_confidence_threshold
    try:
        return float(setting.value)
    except ValueError:
        return settings.default_confidence_threshold


def _to_schema(c: ComplaintModel) -> ComplaintSchema:
    submitted_iso = (
        c.submitted_at.isoformat()
        if isinstance(c.submitted_at, datetime)
        else str(c.submitted_at)
    )
    reasons = [
        ReasonSchema(feature=str(r.get("feature", "")), contribution=float(r.get("contribution", 0.0)))
        for r in (c.reasons or [])
    ]
    location = None
    if isinstance(c.location, dict) and {"lat", "lng", "label"} <= c.location.keys():
        location = ComplaintLocationSchema(
            lat=float(c.location["lat"]),
            lng=float(c.location["lng"]),
            label=str(c.location["label"]),
        )
    return ComplaintSchema(
        id=c.id,
        text=c.text,
        consumer_account=c.consumer_account,
        submitted_at=submitted_iso,
        status=c.status,  # type: ignore[arg-type]
        category=c.category,  # type: ignore[arg-type]
        recommended_office=c.recommended_office,
        predicted_hours=c.predicted_hours,
        sla_limit_hours=c.sla_limit_hours,
        sla_risk=c.sla_risk,  # type: ignore[arg-type]
        priority=c.priority,  # type: ignore[arg-type]
        confidence=c.confidence,
        needs_review=c.needs_review,
        safety_flag=c.safety_flag,
        reasons=reasons,
        location=location,
        consumer_name=c.consumer_name,
        feeder=c.feeder,
        safety_rule=c.safety_rule,
        photo_url=c.photo_url,
        nearest_unit=c.nearest_unit,
        distance_km=c.distance_km,
        eta_mins=c.eta_mins,
        lifecycle_stage=c.lifecycle_stage,
        original_text=c.original_text or c.text,
        original_language=c.original_language or "en",
        ai_original_category=c.ai_original_category or c.category,
        ai_original_office=c.ai_original_office or c.recommended_office,
        ai_original_priority=c.ai_original_priority or c.priority,
        ai_original_confidence=c.ai_original_confidence if c.ai_original_confidence is not None else c.confidence,
        ai_original_hours=c.ai_original_hours if c.ai_original_hours is not None else c.predicted_hours,
        ai_subtype=c.ai_subtype,
        breach_probability=c.breach_probability,
        auto_route_eligible=c.auto_route_eligible,
        assigned_to=c.assigned_to,
        assigned_by=c.assigned_by,
        reopen_count=c.reopen_count,
        verification_outcome=c.verification_outcome,
        estimate_disclaimer=str(load_sla_config().get("disclaimer", "")),
    )


def _sort_complaints(items: list[ComplaintModel]) -> list[ComplaintModel]:
    """Deterministic queue sort: safety_flag desc, sla_risk desc, submitted_at asc."""
    def sort_key(c: ComplaintModel) -> tuple[int, int, float]:
        ts = c.submitted_at.timestamp() if isinstance(c.submitted_at, datetime) else 0.0
        return (
            0 if c.safety_flag else 1,
            -_SLA_RISK_RANK.get(c.sla_risk, 0),
            ts,
        )
    return sorted(items, key=sort_key)


def _next_audit_seq(db: Session) -> int:
    max_seq = db.scalar(select(func.max(AuditLogModel.seq_number)))
    return (int(max_seq) if max_seq is not None else 900) + 1


def _resolve_reviewer_name(
    token_payload: dict[str, Any] | None,
    x_reviewer_name: str | None,
) -> str:
    if token_payload and token_payload.get("name"):
        return str(token_payload["name"])
    if x_reviewer_name and x_reviewer_name.strip():
        return x_reviewer_name.strip()
    return "Neha Sharma"


@router.post("/complaints", response_model=ComplaintSchema, status_code=status.HTTP_201_CREATED)
def create_complaint(
    payload: SubmitComplaintRequest,
    db: Session = Depends(get_db),
) -> ComplaintSchema:
    now = datetime.now(_IST)
    threshold = _get_threshold(db)

    prediction = predict_complaint(
        text=payload.text,
        consumer_account=payload.consumer_account,
        category_hint=payload.category_hint,
        location_label=payload.location.label if payload.location else None,
        submitted_at=now,
        confidence_threshold=threshold,
    )

    max_seq = db.scalar(select(func.max(ComplaintModel.seq_number)))
    next_seq = (int(max_seq) if max_seq is not None else 100) + 1
    complaint_id = f"DEMO-{next_seq}"

    location_dict = (
        payload.location.model_dump()
        if payload.location is not None
        else {
            "lat": 28.9845,
            "lng": 77.0189,
            "label": f"{prediction.recommended_office} • {prediction.feeder}",
        }
    )

    record = ComplaintModel(
        id=complaint_id,
        seq_number=next_seq,
        text=payload.text.strip(),
        consumer_account=payload.consumer_account.strip(),
        phone=payload.phone,
        submitted_at=now,
        status="OPEN",
        category=prediction.category,
        recommended_office=prediction.recommended_office,
        predicted_hours=prediction.predicted_hours,
        sla_limit_hours=prediction.sla_limit_hours,
        sla_risk=prediction.sla_risk,
        priority=prediction.priority,
        confidence=prediction.confidence,
        needs_review=prediction.needs_review,
        safety_flag=prediction.safety_flag,
        reasons=prediction.reasons,
        location=location_dict,
        feeder=prediction.feeder,
        safety_rule=prediction.safety_rule,
        photo_url=payload.photo_url,
        photo_count=payload.photo_count,
        nearest_unit=prediction.nearest_unit,
        distance_km=prediction.distance_km,
        eta_mins=prediction.eta_mins,
        model_version=settings.model_version,
        lifecycle_stage="OPEN",
        original_text=payload.text.strip(),
        original_language=(payload.original_language or "en").strip().lower()[:16],
        ai_original_category=prediction.category,
        ai_original_office=prediction.recommended_office,
        ai_original_priority=prediction.priority,
        ai_original_confidence=prediction.confidence,
        ai_original_hours=prediction.predicted_hours,
        ai_subtype=prediction.subtype,
        breach_probability=prediction.breach_probability,
        auto_route_eligible=prediction.auto_route_eligible,
    )
    db.add(record)
    db.flush()

    record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage="AI_ANALYSED",
        actor_name="URJASATHI AI Engine",
        actor_role="SYSTEM",
        notes=(
            f"Category={prediction.category} ({prediction.confidence:.2f}), "
            f"Office={prediction.recommended_office}, "
            f"Forecast={prediction.predicted_hours:.1f}h (estimate only), "
            f"BreachProb={prediction.breach_probability:.2f}"
        ),
        sync_status=False,
    )
    if payload.photo_url:
        db.add(
            ComplaintEvidenceModel(
                id=f"EVD-{uuid.uuid4().hex[:12].upper()}",
                complaint_id=record.id,
                url=payload.photo_url,
                evidence_kind="CONSUMER_FILING",
                lifecycle_stage="AI_ANALYSED",
                uploaded_by=payload.consumer_account.strip(),
                uploaded_role="CONSUMER",
                notes="Initial complaint attachment",
                created_at=now,
            )
        )
    db.commit()
    db.refresh(record)
    return _to_schema(record)


@router.get("/complaints", response_model=list[ComplaintSchema])
def list_complaints(
    status_filter: Status | None = Query(default=None, alias="status"),
    category: Category | None = Query(default=None),
    priority: Priority | None = Query(default=None),
    safety_only: bool = Query(default=False),
    needs_review_only: bool = Query(default=False),
    office: str | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[ComplaintSchema]:
    stmt = select(ComplaintModel)
    if status_filter is not None:
        stmt = stmt.where(ComplaintModel.status == status_filter)
    if category is not None:
        stmt = stmt.where(ComplaintModel.category == category)
    if priority is not None:
        stmt = stmt.where(ComplaintModel.priority == priority)
    if safety_only:
        stmt = stmt.where(ComplaintModel.safety_flag.is_(True))
    if needs_review_only:
        stmt = stmt.where(ComplaintModel.needs_review.is_(True))
    if office is not None:
        stmt = stmt.where(ComplaintModel.recommended_office == office)

    rows = list(db.scalars(stmt).all())

    if search and search.strip():
        q = search.strip().lower()
        rows = [
            c
            for c in rows
            if q in f"{c.id} {c.text} {c.recommended_office} {c.consumer_account} {c.feeder or ''}".lower()
        ]

    sorted_rows = _sort_complaints(rows)
    return [_to_schema(c) for c in sorted_rows]


@router.get("/complaints/{complaint_id}", response_model=ComplaintSchema)
def get_complaint(complaint_id: str, db: Session = Depends(get_db)) -> ComplaintSchema:
    record = db.scalar(
        select(ComplaintModel).where(func.upper(ComplaintModel.id) == complaint_id.upper())
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint {complaint_id} not found.",
        )
    return _to_schema(record)


@router.post("/complaints/{complaint_id}/review", response_model=ComplaintSchema)
def submit_review(
    complaint_id: str,
    decision: ReviewDecisionRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    x_reviewer_name: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> ComplaintSchema:
    record = db.scalar(
        select(ComplaintModel).where(func.upper(ComplaintModel.id) == complaint_id.upper())
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint {complaint_id} not found.",
        )

    before_cat = record.category
    before_office = record.recommended_office
    before_priority = record.priority
    before_conf = record.confidence

    next_cat = decision.category or before_cat
    next_office = decision.office or before_office
    next_priority: Priority = (
        "URGENT"
        if decision.action == "ESCALATE"
        else (decision.priority or before_priority)  # type: ignore[assignment]
    )
    next_safety = True if decision.action == "ESCALATE" else record.safety_flag
    next_sla_risk: SlaRisk = "HIGH" if decision.action == "ESCALATE" else record.sla_risk  # type: ignore[assignment]

    record.category = next_cat
    record.recommended_office = next_office
    record.priority = next_priority
    record.safety_flag = next_safety
    record.sla_risk = next_sla_risk
    record.needs_review = False
    record.status = "IN_PROGRESS"

    final_decision = (
        "Escalated"
        if decision.action == "ESCALATE"
        else "Corrected"
        if decision.action == "CORRECT"
        else "Accepted"
    )
    changed = (
        decision.action != "ACCEPT"
        or next_cat != before_cat
        or next_office != before_office
        or next_priority != before_priority
    )

    reviewer = _resolve_reviewer_name(token_payload, x_reviewer_name)
    now = datetime.now(_IST)
    audit_seq = _next_audit_seq(db)
    note_suffix = f" • Note: {decision.comment.strip()}" if decision.comment and decision.comment.strip() else ""

    db.add(
        AuditLogModel(
            id=f"AUD-{audit_seq}",
            seq_number=audit_seq,
            complaint_id=record.id,
            timestamp=_format_ist_label(now),
            created_at=now,
            ai_prediction=f"{_CATEGORY_LABELS.get(before_cat, before_cat)} ({before_conf:.2f})",
            model_version=record.model_version,
            reviewer=reviewer,
            final_decision=final_decision,
            changed=changed,
            before=f"Category: {before_cat} • Priority: {before_priority} • Office: {before_office}",
            after=(
                "Unchanged — Accepted as recommended"
                if decision.action == "ACCEPT" and not changed
                else f"Category: {next_cat} • Priority: {next_priority} • Office: {next_office}{note_suffix}"
            ),
            comment=decision.comment,
        )
    )

    # Preserve original AI prediction separately in structured officer feedback table
    # NEVER auto-retrains production models.
    db.add(
        OfficerFeedbackModel(
            id=f"FBK-{uuid.uuid4().hex[:12].upper()}",
            complaint_id=record.id,
            original_category=record.ai_original_category or before_cat,
            original_office=record.ai_original_office or before_office,
            original_priority=record.ai_original_priority or before_priority,
            original_confidence=record.ai_original_confidence if record.ai_original_confidence is not None else before_conf,
            decision=decision.action,
            corrected_category=next_cat if next_cat != before_cat else None,
            corrected_office=next_office if next_office != before_office else None,
            corrected_priority=next_priority if next_priority != before_priority else None,
            override_reason=decision.comment,
            reviewer_id=str(token_payload.get("sub")) if token_payload else None,
            reviewer_name=reviewer,
            reviewer_role=str(token_payload.get("role", "OPERATOR")) if token_payload else "OPERATOR",
            model_version=record.model_version,
            approved_for_retraining=False,
            created_at=now,
        )
    )

    target_stage = "ESCALATED" if decision.action == "ESCALATE" else "OFFICER_REVIEW"
    record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage=target_stage,
        actor_id=str(token_payload.get("sub")) if token_payload else None,
        actor_name=reviewer,
        actor_role=str(token_payload.get("role", "OPERATOR")) if token_payload else "OPERATOR",
        notes=decision.comment or f"Officer decision: {final_decision}",
        sync_status=False,
    )

    db.commit()
    db.refresh(record)
    return _to_schema(record)


@router.post("/complaints/{complaint_id}/false-alarm", response_model=ComplaintSchema)
def mark_false_alarm(
    complaint_id: str,
    payload: FalseAlarmRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    x_reviewer_name: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> ComplaintSchema:
    record = db.scalar(
        select(ComplaintModel).where(func.upper(ComplaintModel.id) == complaint_id.upper())
    )
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint {complaint_id} not found.",
        )

    reason = payload.reason.strip()
    if len(reason) < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="A written reason is required to mark a safety alert as a false alarm.",
        )

    before_priority = record.priority
    before_cat = record.category
    before_conf = record.confidence

    record.safety_flag = False
    record.priority = "NORMAL"
    record.needs_review = False
    record.status = "RESOLVED"

    reviewer = _resolve_reviewer_name(token_payload, x_reviewer_name)
    now = datetime.now(_IST)
    audit_seq = _next_audit_seq(db)

    db.add(
        AuditLogModel(
            id=f"AUD-{audit_seq}",
            seq_number=audit_seq,
            complaint_id=record.id,
            timestamp=_format_ist_label(now),
            created_at=now,
            ai_prediction=f"{_CATEGORY_LABELS.get(before_cat, before_cat)} ({before_conf:.2f})",
            model_version=record.model_version,
            reviewer=reviewer,
            final_decision="Corrected",
            changed=True,
            before=f"Safety Alert: true • Priority: {before_priority}",
            after=f"Marked false alarm & closed — Reason: {reason}",
            comment=reason,
        )
    )

    db.commit()
    db.refresh(record)
    return _to_schema(record)
