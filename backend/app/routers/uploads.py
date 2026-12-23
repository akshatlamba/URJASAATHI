from __future__ import annotations

import base64
import re
import uuid
from pathlib import Path

from fastapi import APIRouter, HTTPException, status
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from ..config import BACKEND_ROOT

router = APIRouter(prefix="/api/uploads", tags=["uploads"])

UPLOADS_DIR = BACKEND_ROOT / "uploads"
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
_SAFE_FILENAME_RE = re.compile(r"^[a-f0-9]{32}\.(jpg|png|webp)$")

_MIME_TO_EXT = {
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
}

_EXT_TO_MIME = {
    ".jpg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
}


class PhotoUploadRequest(BaseModel):
    data_url: str = Field(..., min_length=20, max_length=7_500_000)
    filename: str | None = Field(default=None, max_length=160)


class PhotoUploadResponse(BaseModel):
    url: str
    filename: str
    size_bytes: int
    content_type: str


def _detect_image_type(raw: bytes, declared_mime: str | None) -> tuple[str, str]:
    if raw.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", "jpg"
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", "png"
    if len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        return "image/webp", "webp"
    if declared_mime and declared_mime in _MIME_TO_EXT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file bytes do not match a supported image format (JPEG, PNG, or WebP).",
        )
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Only JPEG, PNG, and WebP images are supported.",
    )


@router.post("/photo", response_model=PhotoUploadResponse, status_code=status.HTTP_201_CREATED)
def upload_photo(payload: PhotoUploadRequest) -> PhotoUploadResponse:
    raw_str = payload.data_url.strip()
    declared_mime: str | None = None
    b64_data = raw_str

    if raw_str.startswith("data:"):
        header, _, remainder = raw_str.partition(",")
        if ";base64" not in header.lower() or not remainder:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid image data URL encoding.",
            )
        declared_mime = header[5:].split(";")[0].strip().lower()
        b64_data = remainder

    try:
        decoded = base64.b64decode(b64_data, validate=True)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not decode uploaded image payload.",
        ) from exc

    if len(decoded) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded image is empty.",
        )
    if len(decoded) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Image exceeds the 5 MB size limit.",
        )

    content_type, ext = _detect_image_type(decoded, declared_mime)
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}.{ext}"
    dest: Path = UPLOADS_DIR / stored_name
    dest.write_bytes(decoded)

    return PhotoUploadResponse(
        url=f"/api/uploads/{stored_name}",
        filename=stored_name,
        size_bytes=len(decoded),
        content_type=content_type,
    )


@router.get("/{filename}")
def get_uploaded_photo(filename: str) -> FileResponse:
    if not _SAFE_FILENAME_RE.match(filename):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")
    file_path = UPLOADS_DIR / filename
    if not file_path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")
    media_type = _EXT_TO_MIME.get(file_path.suffix.lower(), "application/octet-stream")
    return FileResponse(
        path=file_path,
        media_type=media_type,
        headers={"X-Content-Type-Options": "nosniff"},
    )
