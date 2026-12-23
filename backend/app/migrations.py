"""
Safe, additive, idempotent database schema migrations.

Preserves all existing rows in SQLite and PostgreSQL without dropping tables.
"""

from __future__ import annotations

from sqlalchemy import inspect, text
from sqlalchemy.engine import Engine

_ADDITIVE_COMPLAINT_COLUMNS: list[tuple[str, str]] = [
    ("lifecycle_stage", "VARCHAR(48) NOT NULL DEFAULT 'OPEN'"),
    ("original_text", "TEXT"),
    ("original_language", "VARCHAR(16) NOT NULL DEFAULT 'en'"),
    ("ai_original_category", "VARCHAR(24)"),
    ("ai_original_office", "VARCHAR(120)"),
    ("ai_original_priority", "VARCHAR(16)"),
    ("ai_original_confidence", "FLOAT"),
    ("ai_original_hours", "FLOAT"),
    ("ai_subtype", "VARCHAR(64)"),
    ("breach_probability", "FLOAT"),
    ("auto_route_eligible", "BOOLEAN NOT NULL DEFAULT FALSE"),
    ("assigned_to", "VARCHAR(120)"),
    ("assigned_by", "VARCHAR(120)"),
    ("reopen_count", "INTEGER NOT NULL DEFAULT 0"),
    ("verification_outcome", "VARCHAR(48)"),
]


def run_additive_migrations(engine: Engine) -> list[str]:
    """Add missing Stage 2 columns safely and backfill non-destructive defaults."""
    applied: list[str] = []
    inspector = inspect(engine)
    if "complaints" not in inspector.get_table_names():
        return applied

    existing_cols = {col["name"] for col in inspector.get_columns("complaints")}
    with engine.begin() as conn:
        for col_name, col_ddl in _ADDITIVE_COMPLAINT_COLUMNS:
            if col_name not in existing_cols:
                conn.execute(text(f"ALTER TABLE complaints ADD COLUMN {col_name} {col_ddl}"))
                applied.append(col_name)

        # Backfill original AI snapshot & coarse lifecycle stage for legacy records without overwriting
        conn.execute(
            text(
                "UPDATE complaints SET original_text = text WHERE original_text IS NULL"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET ai_original_category = category "
                "WHERE ai_original_category IS NULL"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET ai_original_office = recommended_office "
                "WHERE ai_original_office IS NULL"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET ai_original_priority = priority "
                "WHERE ai_original_priority IS NULL"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET ai_original_confidence = confidence "
                "WHERE ai_original_confidence IS NULL"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET ai_original_hours = predicted_hours "
                "WHERE ai_original_hours IS NULL"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET lifecycle_stage = 'RESOLVED' "
                "WHERE status = 'RESOLVED' AND lifecycle_stage = 'OPEN'"
            )
        )
        conn.execute(
            text(
                "UPDATE complaints SET lifecycle_stage = 'IN_PROGRESS' "
                "WHERE status = 'IN_PROGRESS' AND lifecycle_stage = 'OPEN'"
            )
        )

    return applied
