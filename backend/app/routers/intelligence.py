from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from ..database import get_db
from ..intelligence import (
    compute_sla_summary,
    detect_outage_clusters,
    find_duplicate_candidates,
)
from ..models import ComplaintModel, IntelligenceReviewModel, OfficerFeedbackModel
from ..security import require_roles

router = APIRouter(prefix="/api", tags=["intelligence"])

_LANG_REGISTRY_PATH = Path(__file__).resolve().parent.parent / "i18n" / "languages.json"


class IntelligenceReviewRequest(BaseModel):
    item_key: str = Field(..., min_length=3, max_length=160)
    decision: Literal["CONFIRMED", "DISMISSED", "NEEDS_FIELD_CHECK"]
    notes: str | None = Field(default=None, max_length=500)


@router.get("/complaints/{complaint_id}/duplicates")
def get_complaint_duplicates(
    complaint_id: str,
    time_window_hours: float = Query(default=24.0, ge=1.0, le=168.0),
    radius_km: float = Query(default=1.5, ge=0.1, le=20.0),
    min_score: float = Query(default=0.45, ge=0.1, le=0.99),
    _token: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    target = db.scalar(
        select(ComplaintModel).where(func.upper(ComplaintModel.id) == complaint_id.upper())
    )
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Complaint {complaint_id} not found.",
        )
    pool = list(db.scalars(select(ComplaintModel)).all())
    candidates = find_duplicate_candidates(
        target=target,
        pool=pool,
        time_window_hours=time_window_hours,
        radius_km=radius_km,
        min_score=min_score,
    )
    return {
        "complaint_id": target.id,
        "count": len(candidates),
        "candidates": candidates,
    }


@router.get("/intelligence/duplicates")
def list_all_duplicate_pairs(
    time_window_hours: float = Query(default=24.0, ge=1.0, le=168.0),
    radius_km: float = Query(default=1.5, ge=0.1, le=20.0),
    min_score: float = Query(default=0.50, ge=0.1, le=0.99),
    _token: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    rows = list(db.scalars(select(ComplaintModel)).all())
    reviews = {
        r.item_key: {"decision": r.decision, "reviewer": r.reviewer_name, "notes": r.notes}
        for r in db.scalars(
            select(IntelligenceReviewModel)
            .where(IntelligenceReviewModel.item_type == "DUPLICATE")
            .order_by(IntelligenceReviewModel.created_at.asc())
        ).all()
    }
    seen_pairs: set[str] = set()
    pairs: list[dict[str, Any]] = []
    for c in rows:
        for cand in find_duplicate_candidates(c, rows, time_window_hours, radius_km, min_score):
            key = cand["pair_key"]
            if key in seen_pairs:
                continue
            seen_pairs.add(key)
            cand["primary_id"] = c.id
            cand["review_status"] = reviews.get(key)
            pairs.append(cand)
    pairs.sort(key=lambda p: p["similarity_score"], reverse=True)
    return {"count": len(pairs), "pairs": pairs}


@router.post("/intelligence/duplicates/review")
def review_duplicate_pair(
    payload: IntelligenceReviewRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    review = IntelligenceReviewModel(
        id=f"REV-{uuid.uuid4().hex[:12].upper()}",
        item_type="DUPLICATE",
        item_key=payload.item_key,
        decision=payload.decision,
        notes=payload.notes,
        reviewer_name=str(token_payload.get("name", "Operator")),
        reviewer_role=str(token_payload.get("role", "OPERATOR")),
        created_at=datetime.now(timezone.utc),
    )
    db.add(review)
    db.commit()
    return {"id": review.id, "item_key": review.item_key, "decision": review.decision}


@router.get("/intelligence/clusters")
def get_outage_clusters(
    time_window_hours: float = Query(default=12.0, ge=1.0, le=168.0),
    radius_km: float = Query(default=2.0, ge=0.2, le=25.0),
    min_cluster_size: int = Query(default=2, ge=2, le=20),
    _token: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    rows = list(db.scalars(select(ComplaintModel)).all())
    clusters = detect_outage_clusters(
        rows,
        time_window_hours=time_window_hours,
        radius_km=radius_km,
        min_cluster_size=min_cluster_size,
    )
    reviews = {
        r.item_key: {"decision": r.decision, "reviewer": r.reviewer_name, "notes": r.notes}
        for r in db.scalars(
            select(IntelligenceReviewModel)
            .where(IntelligenceReviewModel.item_type == "CLUSTER")
            .order_by(IntelligenceReviewModel.created_at.asc())
        ).all()
    }
    for cl in clusters:
        cl["review_status"] = reviews.get(cl["cluster_id"])
    return {"count": len(clusters), "clusters": clusters}


@router.post("/intelligence/clusters/review")
def review_outage_cluster(
    payload: IntelligenceReviewRequest,
    token_payload: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    review = IntelligenceReviewModel(
        id=f"REV-{uuid.uuid4().hex[:12].upper()}",
        item_type="CLUSTER",
        item_key=payload.item_key,
        decision=payload.decision,
        notes=payload.notes,
        reviewer_name=str(token_payload.get("name", "Operator")),
        reviewer_role=str(token_payload.get("role", "OPERATOR")),
        created_at=datetime.now(timezone.utc),
    )
    db.add(review)
    db.commit()
    return {"id": review.id, "item_key": review.item_key, "decision": review.decision}


@router.get("/sla/summary")
def get_sla_summary(
    _token: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    rows = list(db.scalars(select(ComplaintModel)).all())
    return compute_sla_summary(rows)


@router.get("/feedback")
def list_officer_feedback(
    _token: dict[str, Any] = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    rows = db.scalars(
        select(OfficerFeedbackModel).order_by(OfficerFeedbackModel.created_at.desc())
    ).all()
    return {
        "notice": (
            "Structured feedback is preserved for future reviewed model improvement. "
            "No production model is ever automatically retrained from unreviewed feedback."
        ),
        "count": len(rows),
        "items": [
            {
                "id": f.id,
                "complaint_id": f.complaint_id,
                "original_category": f.original_category,
                "original_office": f.original_office,
                "original_priority": f.original_priority,
                "original_confidence": f.original_confidence,
                "decision": f.decision,
                "corrected_category": f.corrected_category,
                "corrected_office": f.corrected_office,
                "corrected_priority": f.corrected_priority,
                "override_reason": f.override_reason,
                "reviewer_name": f.reviewer_name,
                "reviewer_role": f.reviewer_role,
                "model_version": f.model_version,
                "approved_for_retraining": f.approved_for_retraining,
                "created_at": f.created_at.isoformat() if isinstance(f.created_at, datetime) else str(f.created_at),
            }
            for f in rows
        ],
    }


@router.get("/languages")
def list_supported_languages() -> dict[str, Any]:
    if _LANG_REGISTRY_PATH.exists():
        return json.loads(_LANG_REGISTRY_PATH.read_text(encoding="utf-8"))
    return {
        "default_language": "en",
        "languages": [
            {"code": "en", "name": "English", "native_name": "English", "status": "operational", "script": "Latin"},
            {"code": "hi", "name": "Hindi", "native_name": "हिन्दी", "status": "operational", "script": "Devanagari"},
        ],
    }


@router.get("/integrations/status")
def get_external_integrations_status(
    _token: dict[str, Any] = Depends(require_roles("ADMIN", "OPERATOR")),
) -> dict[str, Any]:
    from ..integrations.discom_adapters import get_integrations_status

    return get_integrations_status()
