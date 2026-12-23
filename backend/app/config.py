from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(BACKEND_ROOT / ".env")


def _parse_bool(val: str | None, default: bool) -> bool:
    if val is None:
        return default
    return val.strip().lower() in {"1", "true", "yes", "on"}


def _parse_origins(raw: str | None) -> list[str]:
    if not raw:
        return [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:3010",
            "http://127.0.0.1:3010",
        ]
    return [o.strip() for o in raw.split(",") if o.strip()]


@dataclass(frozen=True)
class Settings:
    app_name: str = "URJASATHI API"
    app_version: str = "0.1.0"
    database_url: str = os.getenv(
        "DATABASE_URL",
        f"sqlite:///{(BACKEND_ROOT / 'urjasathi.db').as_posix()}",
    )
    auth_secret_key: str = os.getenv(
        "AUTH_SECRET_KEY",
        "urjasathi-local-dev-secret-change-in-production",
    )
    token_ttl_hours: int = int(os.getenv("TOKEN_TTL_HOURS", "8"))
    cors_origins: list[str] = field(
        default_factory=lambda: _parse_origins(os.getenv("CORS_ORIGINS"))
    )
    seed_demo_data: bool = _parse_bool(os.getenv("SEED_DEMO_DATA"), True)
    default_confidence_threshold: float = float(
        os.getenv("DEFAULT_CONFIDENCE_THRESHOLD", "0.75")
    )
    app_env: str = os.getenv("APP_ENV", "development").strip().lower()
    allow_demo_otp: bool = _parse_bool(
        os.getenv("ALLOW_DEMO_OTP"),
        os.getenv("APP_ENV", "development").strip().lower() != "production",
    )
    model_version: str = os.getenv("MODEL_VERSION", "v2.5-calibrated")
    dataset_version: str = os.getenv("DATASET_VERSION", "ds-2026-12-demo")


settings = Settings()
