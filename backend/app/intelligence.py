"""
Stage 2 Advanced Intelligence Utilities:
1. Duplicate complaint candidate detection (non-destructive; never auto-discards)
2. Statistical outage / complaint clustering (pattern candidate, NOT proof of confirmed outage)
3. SLA monitoring summary (separates predicted risk from confirmed elapsed breaches)
"""

from __future__ import annotations

import math
import re
from datetime import datetime, timezone
from typing import Any

from .ml.predictor import load_sla_config
from .models import ComplaintModel

_STOPWORDS = {
    "the", "and", "for", "with", "near", "from", "since", "this", "that", "have",
    "not", "are", "was", "has", "very", "too", "our", "your", "here", "there",
    "block", "sector", "road", "gate", "feeder",
}


def _to_utc(dt: datetime) -> datetime:
    return dt.astimezone(timezone.utc) if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def _token_set(text: str) -> set[str]:
    return {
        tok for tok in re.findall(r"[a-z0-9]+", text.lower())
        if len(tok) >= 3 and tok not in _STOPWORDS
    }


def _haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def _coords(c: ComplaintModel) -> tuple[float, float] | None:
    if isinstance(c.location, dict) and "lat" in c.location and "lng" in c.location:
        try:
            return float(c.location["lat"]), float(c.location["lng"])
        except (TypeError, ValueError):
            return None
    return None


def find_duplicate_candidates(
    target: ComplaintModel,
    pool: list[ComplaintModel],
    time_window_hours: float = 24.0,
    radius_km: float = 1.5,
    min_score: float = 0.45,
) -> list[dict[str, Any]]:
    """
    Identify potential duplicate complaints using approved structured attributes
    (time window, category, feeder/area, proximity, token overlap).
    NEVER auto-discards any complaint.
    """
    t_time = _to_utc(target.submitted_at)
    t_tokens = _token_set(target.text)
    t_coords = _coords(target)
    results: list[dict[str, Any]] = []

    for other in pool:
        if other.id == target.id:
            continue
        o_time = _to_utc(other.submitted_at)
        hours_apart = abs((t_time - o_time).total_seconds()) / 3600.0
        if hours_apart > time_window_hours:
            continue

        score = 0.0
        reasons: list[str] = []

        if other.category == target.category:
            score += 0.28
            reasons.append(f"Same category ({target.category})")

        if target.feeder and other.feeder and target.feeder.lower() == other.feeder.lower():
            score += 0.25
            reasons.append(f"Same feeder ({target.feeder})")
        elif other.recommended_office == target.recommended_office:
            score += 0.14
            reasons.append(f"Same office ({target.recommended_office})")

        if target.consumer_account == other.consumer_account:
            score += 0.20
            reasons.append("Same consumer account")

        o_coords = _coords(other)
        dist_km: float | None = None
        if t_coords and o_coords:
            dist_km = _haversine_km(t_coords[0], t_coords[1], o_coords[0], o_coords[1])
            if dist_km <= radius_km:
                score += 0.18
                reasons.append(f"Within {dist_km:.2f} km")

        o_tokens = _token_set(other.text)
        if t_tokens and o_tokens:
            jaccard = len(t_tokens & o_tokens) / max(1, len(t_tokens | o_tokens))
            if jaccard >= 0.20:
                score += min(0.25, jaccard * 0.45)
                reasons.append(f"Description overlap ({jaccard:.2f})")

        score = round(min(0.99, score), 2)
        if score >= min_score:
            pair_ids = sorted([target.id, other.id])
            results.append(
                {
                    "pair_key": f"{pair_ids[0]}::{pair_ids[1]}",
                    "candidate_id": other.id,
                    "candidate_text": other.text,
                    "category": other.category,
                    "feeder": other.feeder,
                    "status": other.status,
                    "lifecycle_stage": other.lifecycle_stage,
                    "hours_apart": round(hours_apart, 1),
                    "distance_km": round(dist_km, 2) if dist_km is not None else None,
                    "similarity_score": score,
                    "reasons": reasons,
                    "notice": "Possible duplicate for officer review. Individual consumer record preserved.",
                }
            )

    results.sort(key=lambda x: x["similarity_score"], reverse=True)
    return results


def detect_outage_clusters(
    complaints: list[ComplaintModel],
    time_window_hours: float = 12.0,
    radius_km: float = 2.0,
    min_cluster_size: int = 2,
) -> list[dict[str, Any]]:
    """
    Group active supply/safety complaints by feeder + time window + spatial proximity.
    Returns statistical cluster candidates (NOT proof of a confirmed outage).
    """
    eligible = [
        c for c in complaints
        if c.status != "RESOLVED" and c.category in {"SUPPLY", "SAFETY", "METER"}
    ]
    by_feeder: dict[str, list[ComplaintModel]] = {}
    for c in eligible:
        key = (c.feeder or c.recommended_office or "UNKNOWN").strip()
        by_feeder.setdefault(key, []).append(c)

    clusters: list[dict[str, Any]] = []
    for feeder, items in by_feeder.items():
        if len(items) < min_cluster_size:
            continue
        items_sorted = sorted(items, key=lambda c: _to_utc(c.submitted_at))
        used: set[str] = set()
        for seed in items_sorted:
            if seed.id in used:
                continue
            seed_time = _to_utc(seed.submitted_at)
            seed_coords = _coords(seed)
            members = [seed]
            used.add(seed.id)

            for other in items_sorted:
                if other.id in used:
                    continue
                hours_diff = abs((_to_utc(other.submitted_at) - seed_time).total_seconds()) / 3600.0
                if hours_diff > time_window_hours:
                    continue
                o_coords = _coords(other)
                if seed_coords and o_coords:
                    if _haversine_km(seed_coords[0], seed_coords[1], o_coords[0], o_coords[1]) > radius_km:
                        continue
                members.append(other)
                used.add(other.id)

            if len(members) >= min_cluster_size:
                coords_list = [co for m in members if (co := _coords(m)) is not None]
                center_lat = round(sum(p[0] for p in coords_list) / len(coords_list), 5) if coords_list else None
                center_lng = round(sum(p[1] for p in coords_list) / len(coords_list), 5) if coords_list else None
                safety_count = sum(1 for m in members if m.safety_flag)
                conf = round(min(0.95, 0.48 + 0.12 * len(members) + (0.08 if safety_count else 0.0)), 2)
                slug = re.sub(r"[^a-z0-9]+", "-", feeder.lower()).strip("-")
                clusters.append(
                    {
                        "cluster_id": f"CLU-{slug}-{members[0].id}",
                        "feeder": feeder,
                        "office": members[0].recommended_office,
                        "member_ids": [m.id for m in members],
                        "member_count": len(members),
                        "safety_flagged_count": safety_count,
                        "center_lat": center_lat,
                        "center_lng": center_lng,
                        "window_hours": time_window_hours,
                        "radius_km": radius_km,
                        "statistical_confidence": conf,
                        "notice": (
                            "Statistical pattern candidate based on time/feeder/proximity grouping. "
                            "Not proof of a confirmed outage — requires authorised officer review."
                        ),
                    }
                )

    clusters.sort(key=lambda cl: (cl["safety_flagged_count"], cl["member_count"]), reverse=True)
    return clusters


def compute_sla_summary(complaints: list[ComplaintModel]) -> dict[str, Any]:
    """
    Separate elapsed/confirmed SLA deadline breaches from AI-predicted breach risk.
    """
    now = datetime.now(timezone.utc)
    cfg = load_sla_config()
    approaching_ratio = float(cfg.get("approaching_deadline_ratio", 0.75))

    confirmed_breached: list[dict[str, Any]] = []
    approaching_deadline: list[dict[str, Any]] = []
    predicted_high_risk: list[dict[str, Any]] = []
    within_sla_count = 0

    for c in complaints:
        if c.status == "RESOLVED":
            continue
        elapsed_h = max(0.0, (now - _to_utc(c.submitted_at)).total_seconds() / 3600.0)
        limit_h = max(0.5, float(c.sla_limit_hours))
        ratio = elapsed_h / limit_h
        item = {
            "id": c.id,
            "category": c.category,
            "office": c.recommended_office,
            "priority": c.priority,
            "lifecycle_stage": c.lifecycle_stage,
            "elapsed_hours": round(elapsed_h, 2),
            "sla_limit_hours": limit_h,
            "predicted_hours": c.predicted_hours,
            "breach_probability": c.breach_probability,
            "safety_flag": c.safety_flag,
        }

        if elapsed_h > limit_h:
            confirmed_breached.append(item)
        elif ratio >= approaching_ratio:
            approaching_deadline.append(item)
        else:
            within_sla_count += 1

        if c.sla_risk == "HIGH" or (c.breach_probability is not None and c.breach_probability >= 0.70):
            predicted_high_risk.append(item)

    return {
        "disclaimer": str(cfg.get("disclaimer", "")),
        "active_count": sum(1 for c in complaints if c.status != "RESOLVED"),
        "within_sla_count": within_sla_count,
        "confirmed_breached_count": len(confirmed_breached),
        "approaching_deadline_count": len(approaching_deadline),
        "predicted_high_risk_count": len(predicted_high_risk),
        "confirmed_breached": confirmed_breached,
        "approaching_deadline": approaching_deadline,
        "predicted_high_risk": predicted_high_risk,
    }
