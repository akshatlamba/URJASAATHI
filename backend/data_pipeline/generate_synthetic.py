"""
Generate a deterministic SYNTHETIC electricity grievance dataset (ILLUSTRATIVE ONLY).

Purpose:
- Enables local end-to-end testing of Anugrah's validation/preprocessing pipeline
  and Divyansh's time-aware, leak-free ML training & evaluation scripts before
  permitted utility data is supplied.
- Deliberately includes:
  * Class imbalance (SAFETY ~9%, METER ~21%, BILLING ~29%, SUPPLY ~41%)
  * Post-filing leakage columns (`closed_by`, `resolved_at`, `resolution_notes`)
    so the validator/preprocessor explicitly proves it drops them.
  * A small rate of duplicate rows and missing optional values for cleaning tests.

Run:
    python -m data_pipeline.generate_synthetic
"""

from __future__ import annotations

import csv
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path

OUT_PATH = Path(__file__).resolve().parent.parent / "data" / "raw" / "synthetic_complaints_raw.csv"
_IST = timezone(timedelta(hours=5, minutes=30))

_OFFICES_AND_FEEDERS = [
    ("Sector 14 Sub-Division", "11 kV Rai Feeder", 28.9845, 77.0189),
    ("Indiranagar O&M", "11 kV Indiranagar Feeder", 12.9784, 77.6408),
    ("Koramangala O&M", "33/11 kV Koramangala", 12.9352, 77.6245),
    ("HSR Sub-Division", "11 kV HSR Feeder-04", 12.9154, 77.6381),
    ("Malleswaram Wing", "11 kV Malleswaram Feeder-02", 13.0031, 77.5643),
    ("Jayanagar Central", "11 kV Jayanagar Feeder-07", 12.9298, 77.5838),
    ("Whitefield Feeder-4", "Whitefield Feeder-4", 12.9855, 77.7365),
]

_TEMPLATES: dict[str, list[tuple[str, float, float]]] = {
    "SUPPLY": [
        ("No power in {block} since {time}, transformer tripped twice", 3.2, 4.0),
        ("Three-phase supply missing on {feeder}, shops running on DG", 4.6, 4.0),
        ("Frequent low voltage 165V damaging borewell pump on {feeder}", 5.4, 6.0),
        ("Underground cable joint fault causing blackout near {block}", 7.8, 6.0),
        ("Repeated power cuts every hour in {block} since afternoon", 3.8, 4.0),
        ("Single phase outage after evening feeder breaker trip at {feeder}", 2.7, 4.0),
        ("Complete supply failure affecting street lane in {block}", 3.5, 4.0),
        ("Voltage fluctuation flickering lights across {block} since morning", 4.1, 6.0),
    ],
    "BILLING": [
        ("Bill jumped from Rs 1,420 to Rs 6,890 without meter reading", 16.5, 24.0),
        ("Duplicate security deposit charged on monthly tariff invoice", 14.0, 48.0),
        ("Solar net-metering export units missing from December bill", 18.0, 48.0),
        ("Incorrect domestic-to-commercial tariff reclassification on bill", 11.5, 24.0),
        ("Overcharge on arrears amount despite paying last invoice online", 13.2, 24.0),
        ("Estimated billing used instead of actual reading in {block}", 15.0, 24.0),
        ("Wrong slab rate applied on latest electricity bill amount", 12.8, 24.0),
    ],
    "METER": [
        ("Smart meter LCD blank since afternoon, prepaid balance unclear", 13.0, 36.0),
        ("Meter terminal box warm after evening voltage surge in {block}", 4.2, 6.0),
        ("CT meter seal damaged after line crew maintenance yesterday", 9.0, 24.0),
        ("Meter display stuck showing same reading for two weeks", 15.5, 36.0),
        ("Prepaid meter not updating after recharge payment confirmation", 10.5, 24.0),
        ("Old electromechanical meter running abnormally fast in {block}", 16.0, 36.0),
    ],
    "SAFETY": [
        ("Pole near school gate sparking since morning, kids pass here", 4.8, 4.0),
        ("Overhead service wire hanging low over bus shelter near {block}", 1.8, 2.0),
        ("Feeder pillar door latch broken and ajar near children park", 3.1, 4.0),
        ("Transformer emitting heavy smoke and burning smell at {block}", 1.6, 2.0),
        ("Snapped live wire lying wet on road near hospital entrance", 1.4, 2.0),
        ("Electric shock felt while touching street pole near market", 2.1, 2.0),
        ("Sparks coming from overhead junction box above bus stop", 2.9, 4.0),
    ],
}

_AMBIGUOUS_PHRASES = [
    "also check nearby junction",
    "please inspect urgently",
    "affecting multiple flats",
    "second complaint this week",
    "no response from local desk",
    "elderly residents affected",
]

_BLOCKS = ["Block A", "Block C", "4th Cross", "Main Market", "19th Main", "Sector 2", "ITPL Main Road"]
_TIMES = ["06:30", "09:15", "14:40", "18:20", "21:15", "22:45"]
_OPERATORS = ["Neha Sharma", "Priya Nair", "Rajesh Kulkarni", "Vikramaditya Deshmukh"]


def generate(n_rows: int = 1600, seed: int = 42, out_path: Path = OUT_PATH) -> Path:
    rng = random.Random(seed)
    out_path.parent.mkdir(parents=True, exist_ok=True)

    categories = ["SUPPLY", "BILLING", "METER", "SAFETY"]
    weights = [0.41, 0.29, 0.21, 0.09]

    start = datetime(2026, 6, 1, 8, 0, tzinfo=_IST)
    end = datetime(2026, 12, 15, 23, 0, tzinfo=_IST)
    total_minutes = int((end - start).total_seconds() // 60)

    fieldnames = [
        "id",
        "submitted_at",
        "consumer_account",
        "text",
        "category",
        "office",
        "feeder",
        "lat",
        "lng",
        "sla_limit_hours",
        "actual_hours",
        "sla_breached",
        # Deliberate post-filing leakage columns to verify validator drops them:
        "closed_by",
        "resolved_at",
        "resolution_notes",
    ]

    rows: list[dict[str, object]] = []
    for i in range(1, n_rows + 1):
        cat = rng.choices(categories, weights=weights, k=1)[0]
        template, base_hours, sla_limit = rng.choice(_TEMPLATES[cat])
        office, feeder, base_lat, base_lng = rng.choice(_OFFICES_AND_FEEDERS)
        if cat == "BILLING":
            office = "HSR Billing Cell"
            feeder = "HSR Billing Cell"

        block = rng.choice(_BLOCKS)
        tm = rng.choice(_TIMES)
        text = template.format(block=block, feeder=feeder, time=tm)

        # Add realistic noise / overlapping terms so model evaluation is non-trivial
        if rng.random() < 0.35:
            text = f"{text}, {rng.choice(_AMBIGUOUS_PHRASES)}"
        if rng.random() < 0.08:
            text = f"{text} — meter nearby"
        if rng.random() < 0.05 and cat != "SAFETY":
            text = f"{text} near pole"

        submitted = start + timedelta(minutes=rng.randint(0, total_minutes))
        night_penalty = 0.8 if (submitted.hour >= 22 or submitted.hour < 6) else 0.0
        actual_hours = round(max(0.4, base_hours + night_penalty + rng.gauss(0.0, 1.15)), 2)
        resolved = submitted + timedelta(hours=actual_hours)
        acct = f"4821 {rng.randint(1000, 9999)} {rng.randint(10, 99)}"

        # Introduce 1% label ambiguity for realistic validation metrics
        row = {
            "id": f"SYN-{i:04d}",
            "submitted_at": submitted.isoformat(),
            "consumer_account": acct,
            "text": text,
            "category": cat,
            "office": office,
            "feeder": feeder,
            "lat": round(base_lat + rng.uniform(-0.015, 0.015), 4),
            "lng": round(base_lng + rng.uniform(-0.015, 0.015), 4),
            "sla_limit_hours": sla_limit,
            "actual_hours": actual_hours,
            "sla_breached": int(actual_hours > sla_limit),
            "closed_by": rng.choice(_OPERATORS),
            "resolved_at": resolved.isoformat(),
            "resolution_notes": f"Closed by {office} after field/desk check",
        }
        rows.append(row)

    # Inject a few intentional duplicate rows & blank optional values to exercise cleaning
    if len(rows) >= 20:
        rows.append(dict(rows[5]))
        rows.append(dict(rows[12]))
        rows[3]["feeder"] = ""

    with out_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)

    print(f"Generated {len(rows)} illustrative rows -> {out_path}")
    return out_path


if __name__ == "__main__":
    generate()
