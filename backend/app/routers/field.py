from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..models import AuditLogModel, ComplaintModel
from ..security import require_roles

router = APIRouter(prefix="/api", tags=["field"])

_IST = timezone(timedelta(hours=5, minutes=30))


class PlannedInterruptionSchema(BaseModel):
    id: str
    title: str
    area: str
    feeder: str
    date: str
    time_window: str
    status: Literal["SCHEDULED", "IN_PROGRESS", "COMPLETED"]
    reason: str
    affected_consumers: int


class OutageZoneSchema(BaseModel):
    id: str
    area: str
    feeder: str
    lat: float
    lng: float
    radius_m: int
    status: Literal["OUTAGE", "SAFETY_ALERT", "PLANNED"]
    affected_consumers: int
    eta_restore: str


class ServiceNotificationSchema(BaseModel):
    id: str
    title: str
    message: str
    timestamp: str
    severity: Literal["URGENT", "INFO", "RESOLVED"]
    read: bool = False


class CompleteTaskRequest(BaseModel):
    notes: str = Field(..., min_length=3, max_length=1000)
    proof_photo_url: str | None = Field(default=None, max_length=512)
    checklist_completed: list[str] = Field(default_factory=list)


_INTERRUPTIONS: list[dict] = [
    {
        "id": "INT-2026-01",
        "title": "Sector 9 & 10 Transformer Maintenance",
        "area": "Sector 9, Sector 10",
        "feeder": "11 kV Rai Feeder",
        "date": "2026-12-22",
        "time_window": "09:30 – 12:30 IST",
        "status": "SCHEDULED",
        "reason": "Preventive oil filtration and bushing inspection",
        "affected_consumers": 420,
    },
    {
        "id": "INT-2026-02",
        "title": "Central Market Cable Upgrade",
        "area": "Central Market Block B",
        "feeder": "33/11 kV Koramangala",
        "date": "2026-12-24",
        "time_window": "07:00 – 10:00 IST",
        "status": "SCHEDULED",
        "reason": "Replacing aged underground XLPE jumper cables",
        "affected_consumers": 680,
    },
    {
        "id": "INT-2026-03",
        "title": "East Industrial Feeder Testing",
        "area": "East Industrial Estate",
        "feeder": "11 kV HSR Feeder-04",
        "date": "2026-12-26",
        "time_window": "11:00 – 14:00 IST",
        "status": "SCHEDULED",
        "reason": "Protection relay calibration and load balancing",
        "affected_consumers": 215,
    },
    {
        "id": "INT-2026-04",
        "title": "Substation North Insulator Wash",
        "area": "Sector 14 North Pocket",
        "feeder": "11 kV Malleswaram Feeder-02",
        "date": "2026-12-19",
        "time_window": "06:30 – 08:30 IST",
        "status": "COMPLETED",
        "reason": "Winter fog flashover prevention cleaning",
        "affected_consumers": 310,
    },
]

_NOTIFICATIONS: list[dict] = [
    {
        "id": "NTF-101",
        "title": "Safety Crew En Route — Vidya Mandir Gate",
        "message": "Line crew dispatched to inspect sparking pole on 11 kV Rai Feeder. Please keep distance.",
        "timestamp": "12 min ago",
        "severity": "URGENT",
        "read": False,
    },
    {
        "id": "NTF-102",
        "title": "Planned Maintenance: Sector 9 & 10",
        "message": "Scheduled supply pause on 22 Dec, 09:30–12:30 IST for transformer maintenance.",
        "timestamp": "2 hrs ago",
        "severity": "INFO",
        "read": False,
    },
    {
        "id": "NTF-103",
        "title": "Feeder Restored — Sector 14 North",
        "message": "Preventive insulator cleaning completed ahead of schedule. Supply is normal.",
        "timestamp": "Yesterday",
        "severity": "RESOLVED",
        "read": True,
    },
]


@router.get("/interruptions", response_model=list[PlannedInterruptionSchema])
def list_interruptions() -> list[PlannedInterruptionSchema]:
    return [PlannedInterruptionSchema(**item) for item in _INTERRUPTIONS]


@router.get("/outages", response_model=list[OutageZoneSchema])
def list_outages(db: Session = Depends(get_db)) -> list[OutageZoneSchema]:
    rows = list(
        db.scalars(
            select(ComplaintModel).where(ComplaintModel.status != "RESOLVED")
        ).all()
    )
    zones: list[OutageZoneSchema] = []
    for c in rows:
        if not (c.safety_flag or c.category == "SUPPLY"):
            continue
        loc = c.location or {}
        lat = float(loc.get("lat", 28.9845))
        lng = float(loc.get("lng", 77.0189))
        zones.append(
            OutageZoneSchema(
                id=c.id,
                area=str(loc.get("label", c.recommended_office)),
                feeder=c.feeder or c.recommended_office,
                lat=lat,
                lng=lng,
                radius_m=280 if c.safety_flag else 450,
                status="SAFETY_ALERT" if c.safety_flag else "OUTAGE",
                affected_consumers=85 if c.safety_flag else 240,
                eta_restore=f"{c.predicted_hours:.1f} hrs",
            )
        )
    # Include one scheduled maintenance zone for rich map context
    zones.append(
        OutageZoneSchema(
            id="INT-2026-01",
            area="Sector 9 & 10 (Planned)",
            feeder="11 kV Rai Feeder",
            lat=28.9912,
            lng=77.0264,
            radius_m=520,
            status="PLANNED",
            affected_consumers=420,
            eta_restore="22 Dec, 12:30 IST",
        )
    )
    return zones


@router.get("/notifications", response_model=list[ServiceNotificationSchema])
def list_notifications() -> list[ServiceNotificationSchema]:
    return [ServiceNotificationSchema(**n) for n in _NOTIFICATIONS]


@router.post("/technician/tasks/{complaint_id}/complete")
def complete_technician_task(
    complaint_id: str,
    payload: CompleteTaskRequest,
    token_payload: dict = Depends(require_roles("TECHNICIAN", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict:
    """
    Field technician completion step.
    CRITICAL ACCOUNTABILITY RULE:
    Submitting field completion notes/proof NEVER auto-closes a complaint to RESOLVED
    and NEVER silently clears a safety flag. It moves the record to
    FIELD_COMPLETED_PENDING_VERIFICATION for separate department verification and
    subsequent consumer confirmation.
    """
    import uuid
    from ..lifecycle import record_lifecycle_event
    from ..models import ComplaintEvidenceModel

    record = db.get(ComplaintModel, complaint_id)
    if record is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Task {complaint_id} not found",
        )

    before_summary = f"{record.category} / {record.priority} / {record.lifecycle_stage}"
    now_ist = datetime.now(_IST)
    tech_name = (
        str(token_payload["name"])
        if token_payload and token_payload.get("name")
        else "Rajesh Kumar"
    )
    tech_role = str(token_payload.get("role", "TECHNICIAN")) if token_payload else "TECHNICIAN"

    # Keep safety_flag intact and coarse status as IN_PROGRESS until department verification
    if payload.proof_photo_url:
        record.photo_url = payload.proof_photo_url
        record.photo_count = max(record.photo_count, 1)
        db.add(
            ComplaintEvidenceModel(
                id=f"EVD-{uuid.uuid4().hex[:12].upper()}",
                complaint_id=record.id,
                url=payload.proof_photo_url,
                evidence_kind="FIELD_COMPLETION",
                lifecycle_stage="FIELD_COMPLETED_PENDING_VERIFICATION",
                uploaded_by=tech_name,
                uploaded_role=tech_role,
                notes=payload.notes.strip(),
                created_at=now_ist,
            )
        )

    checklist_note = (
        f" Checklist items: {len(payload.checklist_completed)} completed."
        if payload.checklist_completed
        else ""
    )
    record_lifecycle_event(
        db=db,
        complaint=record,
        to_stage="FIELD_COMPLETED_PENDING_VERIFICATION",
        actor_id=str(token_payload.get("sub")) if token_payload else None,
        actor_name=tech_name,
        actor_role=tech_role,
        notes=f"Field work submitted (pending verification): {payload.notes.strip()}{checklist_note}",
        evidence_ref=payload.proof_photo_url,
        verification_outcome="PENDING_DEPARTMENT_VERIFICATION",
    )

    max_seq = db.scalar(select(func.max(AuditLogModel.seq_number)))
    next_seq = (int(max_seq) if max_seq is not None else 900) + 1

    db.add(
        AuditLogModel(
            id=f"AUD-{next_seq}",
            seq_number=next_seq,
            complaint_id=record.id,
            timestamp=now_ist.strftime("%d %b, %H:%M IST"),
            ai_prediction=f"{record.category} ({record.confidence:.2f})",
            model_version=settings.model_version,
            reviewer=tech_name,
            final_decision="Accepted",
            changed=True,
            before=before_summary,
            after=f"{record.category} / {record.priority} / FIELD_COMPLETED_PENDING_VERIFICATION",
            comment=f"Field proof submitted (awaiting dept verification): {payload.notes.strip()}{checklist_note}",
        )
    )
    db.commit()
    return {
        "id": record.id,
        "status": record.status,
        "lifecycle_stage": record.lifecycle_stage,
        "safety_flag": record.safety_flag,
        "photo_url": record.photo_url,
        "completed_by": tech_name,
        "verification_required": True,
    }
