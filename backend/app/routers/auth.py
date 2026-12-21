from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import UserModel
from ..schemas import LoginRequest, Role, SessionResponse, UserSchema
from ..security import create_access_token, extract_bearer_payload, require_roles, verify_password

router = APIRouter(tags=["auth"])


def _role_label(role: Role) -> str:
    if role == "CONSUMER":
        return "a Consumer"
    if role == "OPERATOR":
        return "an Operator"
    if role == "TECHNICIAN":
        return "a Technician"
    return "an Admin"


@router.post("/auth/login", response_model=SessionResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> SessionResponse:
    identifier = payload.email.strip().lower()
    compact_digits = identifier.replace(" ", "")

    users = db.scalars(select(UserModel).where(UserModel.is_active.is_(True))).all()
    matched: UserModel | None = None
    for u in users:
        email_match = u.email.lower() == identifier
        acct_match = bool(
            u.consumer_account
            and u.consumer_account.replace(" ", "").lower() == compact_digits
        )
        if email_match or acct_match:
            matched = u
            break

    if matched is None or not verify_password(payload.password, matched.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    if matched.role != payload.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account is not {_role_label(payload.role)} account",
        )

    token, expires_at = create_access_token(matched)
    return SessionResponse(
        user=UserSchema.model_validate(matched),
        token=token,
        expires_at=expires_at,
    )


@router.get("/auth/me", response_model=UserSchema)
def get_me(
    token_payload: dict | None = Depends(extract_bearer_payload),
    db: Session = Depends(get_db),
) -> UserSchema:
    if not token_payload or not token_payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
        )
    user = db.get(UserModel, str(token_payload["sub"]))
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )
    return UserSchema.model_validate(user)


@router.get("/api/users", response_model=list[UserSchema])
def list_users(
    _token: dict = Depends(require_roles("ADMIN")),
    db: Session = Depends(get_db),
) -> list[UserSchema]:
    users = db.scalars(select(UserModel).order_by(UserModel.id.asc())).all()
    return [UserSchema.model_validate(u) for u in users]
