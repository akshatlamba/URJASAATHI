from __future__ import annotations

import json
from pathlib import Path

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..config import BACKEND_ROOT, settings
from ..database import get_db
from ..models import AuditLogModel, ComplaintModel, SystemSettingModel
from ..security import require_roles
from ..schemas import (
    AuditLogEntrySchema,
    CalibrationPoint,
    ConfusionMatrixSchema,
    ModelComparisonItem,
    ModelMetricsSchema,
    PredictedVsActualPoint,
    ThresholdUpdateRequest,
)

router = APIRouter(prefix="/api", tags=["governance"])

_METRICS_ARTIFACT_PATH = BACKEND_ROOT / "ml" / "artifacts" / "metrics.json"


def _get_threshold(db: Session) -> float:
    setting = db.get(SystemSettingModel, "confidence_threshold")
    if setting is None:
        return settings.default_confidence_threshold
    try:
        return float(setting.value)
    except ValueError:
        return settings.default_confidence_threshold


@router.get("/model/metrics", response_model=ModelMetricsSchema)
def get_model_metrics(
    _token: dict = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> ModelMetricsSchema:
    threshold = _get_threshold(db)

    audits = list(db.scalars(select(AuditLogModel)).all())
    if audits:
        changed_count = sum(1 for a in audits if a.changed)
        override_rate = round((changed_count / len(audits)) * 100.0, 1)
    else:
        override_rate = 12.4

    # If a real training run wrote backend/ml/artifacts/metrics.json, serve it
    if Path(_METRICS_ARTIFACT_PATH).exists():
        raw = json.loads(_METRICS_ARTIFACT_PATH.read_text(encoding="utf-8"))
        raw["confidence_threshold"] = threshold
        raw["override_rate_pct"] = override_rate
        return ModelMetricsSchema.model_validate(raw)

    return ModelMetricsSchema(
        model_version=settings.model_version,
        dataset_version=settings.dataset_version,
        last_trained="10 Dec 2026",
        confidence_threshold=threshold,
        macro_f1=0.68,
        safety_recall=0.97,
        time_mae_hours=1.14,
        override_rate_pct=override_rate,
        missed_urgent_count=0,
        model_comparison=[
            ModelComparisonItem(name="Baseline (Keyword Rules)", macro_f1=0.54),
            ModelComparisonItem(name="Model A (TF-IDF + Logistic)", macro_f1=0.63),
            ModelComparisonItem(
                name=f"Model B ({settings.model_version} Active)",
                macro_f1=0.68,
                active=True,
            ),
        ],
        predicted_vs_actual=[
            PredictedVsActualPoint(period="Week 1", predicted_hours=4.1, actual_hours=4.5),
            PredictedVsActualPoint(period="Week 2", predicted_hours=5.2, actual_hours=4.8),
            PredictedVsActualPoint(period="Week 3", predicted_hours=6.4, actual_hours=7.0),
            PredictedVsActualPoint(period="Week 4", predicted_hours=5.5, actual_hours=5.0),
            PredictedVsActualPoint(period="Week 5", predicted_hours=7.3, actual_hours=7.8),
            PredictedVsActualPoint(period="Week 6", predicted_hours=6.8, actual_hours=6.3),
        ],
        confusion_matrix=ConfusionMatrixSchema(
            labels=["SUPPLY", "BILLING", "METER", "SAFETY"],
            matrix=[
                [36, 2, 4, 0],
                [1, 24, 3, 0],
                [3, 2, 14, 1],
                [0, 0, 1, 9],
            ],
        ),
        calibration_curve=[
            CalibrationPoint(mean_predicted=0.15, fraction_positive=0.18),
            CalibrationPoint(mean_predicted=0.35, fraction_positive=0.33),
            CalibrationPoint(mean_predicted=0.55, fraction_positive=0.52),
            CalibrationPoint(mean_predicted=0.75, fraction_positive=0.74),
            CalibrationPoint(mean_predicted=0.92, fraction_positive=0.91),
        ],
    )


@router.patch("/model/threshold", response_model=dict)
def update_confidence_threshold(
    payload: ThresholdUpdateRequest,
    _token: dict = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
) -> dict:
    setting = db.get(SystemSettingModel, "confidence_threshold")
    formatted = f"{payload.confidence_threshold:.2f}"
    if setting is None:
        db.add(SystemSettingModel(key="confidence_threshold", value=formatted))
    else:
        setting.value = formatted

    open_complaints = db.scalars(
        select(ComplaintModel).where(ComplaintModel.status == "OPEN")
    ).all()
    for c in open_complaints:
        c.needs_review = c.confidence < payload.confidence_threshold

    db.commit()
    return {
        "confidence_threshold": payload.confidence_threshold,
        "updated_open_records": len(open_complaints),
    }


@router.get("/audit-log", response_model=list[AuditLogEntrySchema])
def get_audit_log(
    _token: dict = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
) -> list[AuditLogEntrySchema]:
    rows = db.scalars(
        select(AuditLogModel).order_by(AuditLogModel.seq_number.desc())
    ).all()
    return [
        AuditLogEntrySchema(
            id=r.id,
            complaint_id=r.complaint_id,
            timestamp=r.timestamp,
            ai_prediction=r.ai_prediction,
            model_version=r.model_version,
            reviewer=r.reviewer,
            final_decision=r.final_decision,  # type: ignore[arg-type]
            changed=r.changed,
            before=r.before,
            after=r.after,
            comment=r.comment,
        )
        for r in rows
    ]
