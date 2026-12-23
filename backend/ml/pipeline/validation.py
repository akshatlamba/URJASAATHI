"""
Data Validation, Configurable Schema Mapping, Leakage Stripping & Hidden-Test Guard.

Strictly enforces Stage 2 confidentiality and integrity guardrails:
- Supports configurable column-mapping JSON (`column_mapping.template.json`).
- Never prints raw complaint text, consumer identifiers, or dataset row samples.
- Strips post-filing leakage fields and sensitive account identifiers.
- Excludes rows on or after `hidden_test_cutoff_iso` (e.g. Feb–Mar 2026 hidden test set).
- Produces chronological train / validation / test splits (default 70 / 15 / 15).
"""

from __future__ import annotations

import csv
import json
from collections import Counter
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from typing import Any

ALLOWED_CATEGORIES = {"SUPPLY", "BILLING", "METER", "SAFETY"}

DEFAULT_MAPPING: dict[str, Any] = {
    "required_columns": {
        "id": "id",
        "submitted_at": "submitted_at",
        "text": "text",
        "category": "category",
        "office": "office",
    },
    "optional_columns": {
        "subtype": "subtype",
        "feeder": "feeder",
        "area": "area",
        "sla_limit_hours": "sla_limit_hours",
        "actual_hours": "actual_hours",
        "sla_breached": "sla_breached",
        "latitude": "latitude",
        "longitude": "longitude",
    },
    "leakage_columns_to_drop": [
        "closed_by",
        "resolved_at",
        "resolution_notes",
        "final_office",
        "final_category",
        "final_subtype",
        "operator_action",
        "officer_override_reason",
        "closure_remarks",
        "actual_cost",
        "consumer_feedback",
        "consumer_account",
    ],
    "category_value_map": {},
    "hidden_test_cutoff_iso": None,
    "outlier_clip_hours": {"min": 0.1, "max": 168.0},
}

PROCESSED_COLUMNS = [
    "id",
    "submitted_at",
    "filing_hour",
    "filing_weekday",
    "text",
    "office",
    "feeder",
    "area",
    "subtype",
    "sla_limit_hours",
    "category",
    "actual_hours",
    "sla_breached",
]


@dataclass(frozen=True)
class SplitResult:
    train_rows: list[dict[str, Any]]
    val_rows: list[dict[str, Any]]
    test_rows: list[dict[str, Any]]
    quality_report: dict[str, Any]


def load_mapping_config(mapping_path: Path | None) -> dict[str, Any]:
    if mapping_path is None:
        return DEFAULT_MAPPING
    raw = json.loads(mapping_path.read_text(encoding="utf-8"))
    merged = dict(DEFAULT_MAPPING)
    merged.update(raw)
    return merged


def _parse_iso(raw: str) -> datetime | None:
    text = raw.strip()
    if not text:
        return None
    try:
        return datetime.fromisoformat(text.replace("Z", "+00:00"))
    except ValueError:
        return None


def _normalize_category(raw: str, value_map: dict[str, str]) -> str | None:
    val = raw.strip()
    if not val:
        return None
    upper = val.upper()
    if upper in ALLOWED_CATEGORIES:
        return upper
    mapped = value_map.get(val.lower())
    if mapped and mapped.upper() in ALLOWED_CATEGORIES:
        return mapped.upper()
    return None


def validate_and_split(
    raw_path: Path,
    mapping: dict[str, Any] | None = None,
    hidden_test_cutoff_iso: str | None = None,
    train_ratio: float = 0.70,
    val_ratio: float = 0.15,
    out_dir: Path | None = None,
) -> SplitResult:
    if not raw_path.exists():
        raise FileNotFoundError(f"Input dataset not found: {raw_path}")

    cfg = mapping or DEFAULT_MAPPING
    req_map: dict[str, str] = cfg.get("required_columns", DEFAULT_MAPPING["required_columns"])
    opt_map: dict[str, str] = cfg.get("optional_columns", DEFAULT_MAPPING["optional_columns"])
    leakage_set = {str(c).lower() for c in cfg.get("leakage_columns_to_drop", [])}
    cat_map: dict[str, str] = {
        str(k).lower(): str(v).upper()
        for k, v in cfg.get("category_value_map", {}).items()
        if not str(k).startswith("_")
    }
    clip_cfg = cfg.get("outlier_clip_hours", {"min": 0.1, "max": 168.0})
    min_h = float(clip_cfg.get("min", 0.1))
    max_h = float(clip_cfg.get("max", 168.0))

    cutoff_str = hidden_test_cutoff_iso or cfg.get("hidden_test_cutoff_iso")
    cutoff_dt = _parse_iso(cutoff_str) if isinstance(cutoff_str, str) and cutoff_str.strip() else None

    with raw_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or []
        missing_cols = [
            f"{canonical}->{source}"
            for canonical, source in req_map.items()
            if source not in fieldnames
        ]
        if missing_cols:
            raise ValueError(f"Dataset missing required mapped columns: {missing_cols}")
        dropped_leakage = sorted(c for c in fieldnames if c.lower() in leakage_set)
        raw_rows = list(reader)

    seen_ids: set[str] = set()
    cleaned: list[dict[str, Any]] = []
    duplicates_removed = 0
    invalid_rows = 0
    hidden_test_excluded = 0
    missing_imputed = 0
    outliers_clipped = 0

    for r in raw_rows:
        rid = str(r.get(req_map["id"]) or "").strip()
        text = " ".join(str(r.get(req_map["text"]) or "").split())
        cat = _normalize_category(str(r.get(req_map["category"]) or ""), cat_map)
        office = str(r.get(req_map["office"]) or "").strip()
        dt = _parse_iso(str(r.get(req_map["submitted_at"]) or ""))

        if not rid or not text or cat is None or not office or dt is None:
            invalid_rows += 1
            continue

        # Never inspect or include hidden evaluation period rows
        if cutoff_dt is not None:
            dt_cmp = dt if dt.tzinfo else dt.replace(tzinfo=cutoff_dt.tzinfo)
            if dt_cmp >= cutoff_dt:
                hidden_test_excluded += 1
                continue

        if rid in seen_ids:
            duplicates_removed += 1
            continue
        seen_ids.add(rid)

        feeder_col = opt_map.get("feeder", "")
        feeder = str(r.get(feeder_col) or "").strip() if feeder_col in r else ""
        if not feeder:
            feeder = office
            missing_imputed += 1

        area_col = opt_map.get("area", "")
        area = str(r.get(area_col) or "").strip() if area_col in r else ""
        if not area:
            area = feeder

        subtype_col = opt_map.get("subtype", "")
        subtype = str(r.get(subtype_col) or "").strip() if subtype_col in r else ""
        if not subtype:
            subtype = f"{cat}_GENERAL"

        sla_col = opt_map.get("sla_limit_hours", "")
        try:
            sla_limit = max(0.5, float(r.get(sla_col) or (4.0 if cat in {"SAFETY", "SUPPLY"} else 24.0)))
        except (TypeError, ValueError):
            sla_limit = 4.0 if cat in {"SAFETY", "SUPPLY"} else 24.0
            missing_imputed += 1

        actual_col = opt_map.get("actual_hours", "")
        try:
            raw_hours = float(r.get(actual_col) or sla_limit)
        except (TypeError, ValueError):
            raw_hours = sla_limit
            missing_imputed += 1
        clipped_hours = max(min_h, min(max_h, raw_hours))
        if clipped_hours != raw_hours:
            outliers_clipped += 1

        breach_col = opt_map.get("sla_breached", "")
        if breach_col in r and str(r.get(breach_col) or "").strip() in {"0", "1"}:
            sla_breached = int(str(r.get(breach_col)).strip())
        else:
            sla_breached = int(clipped_hours > sla_limit)

        cleaned.append(
            {
                "id": rid,
                "submitted_at": dt.isoformat(),
                "filing_hour": int(dt.hour),
                "filing_weekday": int(dt.weekday()),
                "text": text,
                "office": office,
                "feeder": feeder,
                "area": area,
                "subtype": subtype,
                "sla_limit_hours": round(sla_limit, 2),
                "category": cat,
                "actual_hours": round(clipped_hours, 2),
                "sla_breached": sla_breached,
            }
        )

    cleaned.sort(key=lambda item: _parse_iso(str(item["submitted_at"])) or datetime.min)

    n = len(cleaned)
    train_end = int(n * train_ratio)
    val_end = int(n * (train_ratio + val_ratio))
    train_rows = cleaned[:train_end]
    val_rows = cleaned[train_end:val_end]
    test_rows = cleaned[val_end:]

    if out_dir is not None:
        out_dir.mkdir(parents=True, exist_ok=True)
        for name, subset in [("train", train_rows), ("validation", val_rows), ("test", test_rows)]:
            dest = out_dir / f"{name}.csv"
            with dest.open("w", encoding="utf-8", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=PROCESSED_COLUMNS)
                writer.writeheader()
                writer.writerows(subset)

    quality_report: dict[str, Any] = {
        "source_filename": raw_path.name,
        "raw_row_count": len(raw_rows),
        "clean_row_count": n,
        "duplicates_removed": duplicates_removed,
        "invalid_rows_removed": invalid_rows,
        "hidden_test_rows_excluded": hidden_test_excluded,
        "missing_values_imputed": missing_imputed,
        "outliers_clipped": outliers_clipped,
        "leakage_columns_dropped": dropped_leakage,
        "hidden_test_cutoff_applied": cutoff_dt.isoformat() if cutoff_dt else None,
        "split_counts": {
            "train": len(train_rows),
            "validation": len(val_rows),
            "test": len(test_rows),
        },
        "category_counts": dict(Counter(str(r["category"]) for r in cleaned)),
        "office_counts": dict(Counter(str(r["office"]) for r in cleaned)),
    }

    if out_dir is not None:
        (out_dir / "data_quality_report.json").write_text(
            json.dumps(quality_report, indent=2),
            encoding="utf-8",
        )

    return SplitResult(
        train_rows=train_rows,
        val_rows=val_rows,
        test_rows=test_rows,
        quality_report=quality_report,
    )
