"""
Data Validation, Leakage Removal & Temporal Split Pipeline.

Enforces Team Code Storm data-engineering guardrails:
1. Validates required filing-time schema and allowed category values.
2. Drops exact duplicates and trims text / handles missing optional values.
3. Explicitly strips post-filing leakage columns (`closed_by`, `resolved_at`,
   `resolution_notes`, etc.) so ML models can NEVER see future information.
4. Splits chronologically (train 70% / validation 15% / test 15%) by `submitted_at`.
5. Emits a reproducible JSON data quality report.

Run:
    python -m data_pipeline.validate_and_preprocess
"""

from __future__ import annotations

import csv
import json
from collections import Counter
from datetime import datetime
from pathlib import Path

BASE_DATA_DIR = Path(__file__).resolve().parent.parent / "data"
RAW_PATH = BASE_DATA_DIR / "raw" / "synthetic_complaints_raw.csv"
PROCESSED_DIR = BASE_DATA_DIR / "processed"

ALLOWED_CATEGORIES = {"SUPPLY", "BILLING", "METER", "SAFETY"}
REQUIRED_COLUMNS = {"id", "submitted_at", "text", "category", "office"}
LEAKAGE_COLUMNS = {
    "closed_by",
    "resolved_at",
    "resolution_notes",
    "final_office",
    "final_category",
    "operator_action",
}


def validate_and_preprocess(
    raw_path: Path = RAW_PATH,
    out_dir: Path = PROCESSED_DIR,
) -> dict:
    if not raw_path.exists():
        raise FileNotFoundError(f"Raw dataset not found: {raw_path}")

    with raw_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or []
        missing_cols = sorted(REQUIRED_COLUMNS - set(fieldnames))
        if missing_cols:
            raise ValueError(f"Dataset missing required columns: {missing_cols}")
        dropped_leakage_cols = sorted(c for c in fieldnames if c in LEAKAGE_COLUMNS)
        raw_rows = list(reader)

    seen_ids: set[str] = set()
    cleaned: list[dict[str, object]] = []
    duplicate_count = 0
    invalid_row_count = 0
    missing_feeder_filled = 0

    for r in raw_rows:
        rid = (r.get("id") or "").strip()
        text = " ".join((r.get("text") or "").split())
        cat = (r.get("category") or "").strip().upper()
        office = (r.get("office") or "").strip()
        submitted_raw = (r.get("submitted_at") or "").strip()

        if not rid or not text or cat not in ALLOWED_CATEGORIES or not office or not submitted_raw:
            invalid_row_count += 1
            continue

        if rid in seen_ids:
            duplicate_count += 1
            continue
        seen_ids.add(rid)

        try:
            dt = datetime.fromisoformat(submitted_raw)
        except ValueError:
            invalid_row_count += 1
            continue

        feeder = (r.get("feeder") or "").strip()
        if not feeder:
            feeder = office
            missing_feeder_filled += 1

        try:
            actual_hours = max(0.1, min(96.0, float(r.get("actual_hours") or 4.0)))
        except ValueError:
            actual_hours = 4.0

        try:
            sla_limit = max(0.5, float(r.get("sla_limit_hours") or 4.0))
        except ValueError:
            sla_limit = 4.0

        # Strictly emit ONLY filing-time features + supervised targets
        cleaned.append(
            {
                "id": rid,
                "submitted_at": dt.isoformat(),
                "filing_hour": dt.hour,
                "filing_weekday": dt.weekday(),
                "text": text,
                "office": office,
                "feeder": feeder,
                "sla_limit_hours": sla_limit,
                "category": cat,
                "actual_hours": round(actual_hours, 2),
                "sla_breached": int(actual_hours > sla_limit),
            }
        )

    # Sort chronologically for leak-free temporal validation
    cleaned.sort(key=lambda item: datetime.fromisoformat(str(item["submitted_at"])))

    n = len(cleaned)
    train_end = int(n * 0.70)
    val_end = int(n * 0.85)
    splits = {
        "train": cleaned[:train_end],
        "validation": cleaned[train_end:val_end],
        "test": cleaned[val_end:],
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    out_cols = [
        "id",
        "submitted_at",
        "filing_hour",
        "filing_weekday",
        "text",
        "office",
        "feeder",
        "sla_limit_hours",
        "category",
        "actual_hours",
        "sla_breached",
    ]

    for name, subset in splits.items():
        path = out_dir / f"{name}.csv"
        with path.open("w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(f, fieldnames=out_cols)
            writer.writeheader()
            writer.writerows(subset)

    cat_dist = dict(Counter(str(r["category"]) for r in cleaned))
    office_dist = dict(Counter(str(r["office"]) for r in cleaned))
    report = {
        "data_label": "ILLUSTRATIVE SYNTHETIC DATASET (not real utility records)",
        "source_file": raw_path.name,
        "raw_row_count": len(raw_rows),
        "clean_row_count": n,
        "duplicates_removed": duplicate_count,
        "invalid_rows_removed": invalid_row_count,
        "missing_feeder_imputed": missing_feeder_filled,
        "leakage_columns_dropped": dropped_leakage_cols,
        "temporal_splits": {
            "train": {
                "rows": len(splits["train"]),
                "from": splits["train"][0]["submitted_at"] if splits["train"] else None,
                "to": splits["train"][-1]["submitted_at"] if splits["train"] else None,
            },
            "validation": {
                "rows": len(splits["validation"]),
                "from": splits["validation"][0]["submitted_at"] if splits["validation"] else None,
                "to": splits["validation"][-1]["submitted_at"] if splits["validation"] else None,
            },
            "test": {
                "rows": len(splits["test"]),
                "from": splits["test"][0]["submitted_at"] if splits["test"] else None,
                "to": splits["test"][-1]["submitted_at"] if splits["test"] else None,
            },
        },
        "category_distribution": cat_dist,
        "office_distribution": office_dist,
    }
    report_path = out_dir / "data_quality_report.json"
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Validated {n} clean rows ({duplicate_count} dupes dropped, leakage stripped: {dropped_leakage_cols})")
    print(f"Report saved -> {report_path}")
    return report


if __name__ == "__main__":
    validate_and_preprocess()
