from __future__ import annotations

import hashlib
import hmac
import re
import secrets
import time
from dataclasses import dataclass

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, Field

from ..config import settings

router = APIRouter(prefix="/api/otp", tags=["otp"])

OTP_TTL_SECONDS = 300
RESEND_COOLDOWN_SECONDS = 15
MAX_ATTEMPTS = 5


@dataclass
class _OtpRecord:
    code_hash: str
    expires_at: float
    sent_at: float
    attempts: int = 0


_OTP_STORE: dict[str, _OtpRecord] = {}


def _normalize_phone(raw: str) -> str:
    digits = re.sub(r"\D+", "", raw)
    if digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    if len(digits) != 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enter a valid 10-digit Indian mobile number.",
        )
    return digits


def _hash_code(phone: str, code: str) -> str:
    msg = f"{phone}:{code}".encode("utf-8")
    key = settings.auth_secret_key.encode("utf-8")
    return hmac.new(key, msg, hashlib.sha256).hexdigest()


class SendOtpRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=24)


class SendOtpResponse(BaseModel):
    sent: bool
    phone: str
    expires_in_seconds: int
    resend_in_seconds: int
    demo_mode: bool
    demo_code: str | None = None


class VerifyOtpRequest(BaseModel):
    phone: str = Field(..., min_length=10, max_length=24)
    code: str = Field(..., min_length=4, max_length=6)


class VerifyOtpResponse(BaseModel):
    verified: bool
    phone: str


@router.post("/send", response_model=SendOtpResponse)
def send_otp(payload: SendOtpRequest) -> SendOtpResponse:
    phone = _normalize_phone(payload.phone)
    now = time.time()

    existing = _OTP_STORE.get(phone)
    if existing and (now - existing.sent_at) < RESEND_COOLDOWN_SECONDS:
        wait = int(RESEND_COOLDOWN_SECONDS - (now - existing.sent_at)) + 1
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Please wait {wait}s before requesting another OTP.",
        )

    code = f"{secrets.randbelow(9000) + 1000:04d}"
    _OTP_STORE[phone] = _OtpRecord(
        code_hash=_hash_code(phone, code),
        expires_at=now + OTP_TTL_SECONDS,
        sent_at=now,
        attempts=0,
    )

    formatted = f"+91 {phone[:5]} {phone[5:]}"
    if not settings.allow_demo_otp:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Live SMS gateway is not configured in this environment.",
        )
    # No live SMS gateway is configured in local prototype mode; return demo_code
    # explicitly labelled demo_mode=True so local testing can complete verification.
    return SendOtpResponse(
        sent=True,
        phone=formatted,
        expires_in_seconds=OTP_TTL_SECONDS,
        resend_in_seconds=RESEND_COOLDOWN_SECONDS,
        demo_mode=True,
        demo_code=code,
    )


@router.post("/verify", response_model=VerifyOtpResponse)
def verify_otp(payload: VerifyOtpRequest) -> VerifyOtpResponse:
    phone = _normalize_phone(payload.phone)
    code = re.sub(r"\D+", "", payload.code)
    if len(code) != 4:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enter the 4-digit OTP code.",
        )

    record = _OTP_STORE.get(phone)
    now = time.time()
    if record is None or now > record.expires_at:
        _OTP_STORE.pop(phone, None)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP expired or not requested. Click Send OTP to get a new code.",
        )

    if record.attempts >= MAX_ATTEMPTS:
        _OTP_STORE.pop(phone, None)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many wrong attempts. Request a new OTP.",
        )

    expected_hash = _hash_code(phone, code)
    if not hmac.compare_digest(record.code_hash, expected_hash):
        record.attempts += 1
        remaining = MAX_ATTEMPTS - record.attempts
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid OTP code. {remaining} attempt{'s' if remaining != 1 else ''} left.",
        )

    _OTP_STORE.pop(phone, None)
    formatted = f"+91 {phone[:5]} {phone[5:]}"
    return VerifyOtpResponse(verified=True, phone=formatted)
