from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import ComplaintModel
from ..security import require_roles
from ..schemas import (
    Category,
    DailyVolumePoint,
    DashboardStatsSchema,
    OfficeResolutionMetric,
    Priority,
    SlowCategoryItem,
    Status,
)

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

_CATEGORY_LABELS: dict[str, str] = {
    "SAFETY": "Electrical safety hazard",
    "SUPPLY": "No supply",
    "METER": "Meter problem",
    "BILLING": "Billing issue",
}


@router.get("/stats", response_model=DashboardStatsSchema)
def get_dashboard_stats(
    _token: dict = Depends(require_roles("OPERATOR", "ADMIN")),
    db: Session = Depends(get_db),
) -> DashboardStatsSchema:
    complaints = list(db.scalars(select(ComplaintModel)).all())

    by_category: dict[Category, int] = {"SUPPLY": 0, "BILLING": 0, "METER": 0, "SAFETY": 0}
    by_status: dict[Status, int] = {"OPEN": 0, "IN_PROGRESS": 0, "RESOLVED": 0}
    by_priority: dict[Priority, int] = {"URGENT": 0, "HIGH": 0, "NORMAL": 0}

    needs_review_count = 0
    sla_at_risk_count = 0
    safety_alerts_count = 0
    sla_breached_count = 0

    office_buckets: dict[str, dict[str, float | int]] = {}
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    day_counts = [0, 0, 0, 0, 0, 0, 0]

    for c in complaints:
        if c.category in by_category:
            by_category[c.category] += 1  # type: ignore[index]
        if c.status in by_status:
            by_status[c.status] += 1  # type: ignore[index]
        if c.priority in by_priority:
            by_priority[c.priority] += 1  # type: ignore[index]

        if c.status != "RESOLVED":
            if c.needs_review:
                needs_review_count += 1
            if c.sla_risk == "HIGH" or c.predicted_hours > c.sla_limit_hours:
                sla_at_risk_count += 1
            if c.safety_flag:
                safety_alerts_count += 1

        if c.predicted_hours > c.sla_limit_hours or c.sla_risk == "HIGH":
            sla_breached_count += 1

        bucket = office_buckets.setdefault(
            c.recommended_office,
            {"sum_hours": 0.0, "sum_limit": 0.0, "count": 0, "breach_count": 0},
        )
        bucket["sum_hours"] += c.predicted_hours
        bucket["sum_limit"] += c.sla_limit_hours
        bucket["count"] += 1
        if c.predicted_hours > c.sla_limit_hours:
            bucket["breach_count"] += 1

        if isinstance(c.submitted_at, datetime):
            day_counts[c.submitted_at.weekday()] += 1

    total = len(complaints)
    denom = total if total > 0 else 1
    sla_breach_pct = round((sla_breached_count / denom) * 100.0, 1)
    sla_compliance_pct = round(100.0 - sla_breach_pct, 1)

    office_metrics = [
        OfficeResolutionMetric(
            office=office,
            avg_hours=round(float(b["sum_hours"]) / int(b["count"]), 1),
            sla_limit_hours=round(float(b["sum_limit"]) / int(b["count"]), 1),
            breach=(float(b["sum_hours"]) / int(b["count"]) > 4.5) or int(b["breach_count"]) > 0,
            count=int(b["count"]),
        )
        for office, b in office_buckets.items()
    ]
    office_metrics.sort(key=lambda m: m.avg_hours)

    daily_volume = [
        DailyVolumePoint(day=day_names[i], count=day_counts[i])
        for i in range(7)
    ]

    slow_categories = [
        SlowCategoryItem(
            label=f"{_CATEGORY_LABELS.get(c.category, c.category)} ({c.feeder or c.recommended_office})",
            avg_hours=c.predicted_hours,
            breach=c.predicted_hours > c.sla_limit_hours,
        )
        for c in sorted(complaints, key=lambda item: item.predicted_hours, reverse=True)[:5]
    ]

    return DashboardStatsSchema(
        total_count=total,
        open_count=by_status["OPEN"] + by_status["IN_PROGRESS"],
        in_progress_count=by_status["IN_PROGRESS"],
        resolved_count=by_status["RESOLVED"],
        needs_review_count=needs_review_count,
        sla_at_risk_count=sla_at_risk_count,
        safety_alerts_count=safety_alerts_count,
        sla_compliance_pct=sla_compliance_pct,
        sla_breach_pct=sla_breach_pct,
        by_category=by_category,
        by_status=by_status,
        by_priority=by_priority,
        office_metrics=office_metrics,
        daily_volume=daily_volume,
        slow_categories=slow_categories,
    )
