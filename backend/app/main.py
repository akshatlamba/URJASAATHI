from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine
from .migrations import run_additive_migrations
from .routers import auth, complaints, dashboard, field, governance, intelligence, lifecycle, otp, uploads
from .seed import seed_database


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    run_additive_migrations(engine)
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Human-in-the-loop electricity grievance triage API with explicit SOP safety "
            "rules, calibrated confidence, SHAP-style feature attributions, verified "
            "resolution lifecycle, duplicate/cluster detection, and audit logging."
        ),
        lifespan=lifespan,
    )

    @app.middleware("http")
    async def add_security_headers(request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(complaints.router)
    app.include_router(lifecycle.router)
    app.include_router(intelligence.router)
    app.include_router(dashboard.router)
    app.include_router(governance.router)
    app.include_router(uploads.router)
    app.include_router(otp.router)
    app.include_router(field.router)

    @app.get("/health", tags=["health"])
    def health() -> dict[str, str]:
        from .ml.predictor import get_active_model_source

        return {
            "status": "ok",
            "service": settings.app_name,
            "version": settings.app_version,
            "database": "postgresql" if "postgres" in settings.database_url else "sqlite",
            "model_version": settings.model_version,
            "model_source": get_active_model_source(),
        }

    return app


app = create_app()
