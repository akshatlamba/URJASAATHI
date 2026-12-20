# URJASATHI Backend (FastAPI + SQLAlchemy + Local ML Triage)

This service implements the complete REST contract expected by the Next.js frontend ([`src/lib/api.ts`](../src/lib/api.ts) and [`src/app/api/auth/login/route.ts`](../src/app/api/auth/login/route.ts)).

## Quick Start (Zero-Setup Local SQLite)

From `c:\projects\URJASAATHI\backend`:

```powershell
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

On first start, the database is created and idempotently seeded with:
- 3 demo accounts (`consumer@demo.urjasathi.in`, `operator@demo.urjasathi.in`, `admin@demo.urjasathi.in` — password `demo123`)
- 14 realistic Indian utility complaints (`DEMO-101` .. `DEMO-114`)
- 4 initial audit log entries

Interactive Swagger docs: `http://localhost:8000/docs`  
Health check: `http://localhost:8000/health`

## Using PostgreSQL (Docker)

```powershell
docker compose up -d
copy .env.example .env
# In .env, uncomment:
# DATABASE_URL=postgresql+psycopg://urjasathi:urjasathi@localhost:5432/urjasathi
uvicorn app.main:app --reload --port 8000
```

## Connecting the Next.js Frontend

Update `.env.local` in the repo root and restart Next.js:

```env
NEXT_PUBLIC_USE_MOCKS=false
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Running Tests

```powershell
python -m unittest discover -s tests -v
```

## Offline ML Training (Leak-Free, Time-Aware)

```powershell
pip install -r requirements-ml.txt
python -m ml.train --data path\to\local_complaints.csv
```

When `backend/ml/artifacts/metrics.json` is generated, `GET /api/model/metrics` serves it automatically while preserving the live DB review threshold and override rate.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service, DB engine, and model version check |
| `POST` | `/auth/login` | Email or consumer-number login with scrypt + role-mismatch check |
| `GET` | `/auth/me` | Current user from `Authorization: Bearer <jwt>` |
| `GET` | `/api/users` | User directory for `/admin/users` |
| `POST` | `/api/complaints` | Submit complaint, run SOP safety rules + triage + reasons |
| `GET` | `/api/complaints` | Filterable queue sorted `safety_flag desc, sla_risk desc, submitted_at asc` |
| `GET` | `/api/complaints/{id}` | Single complaint detail |
| `POST` | `/api/complaints/{id}/review` | `ACCEPT` / `CORRECT` / `ESCALATE` + immutable audit log entry |
| `POST` | `/api/complaints/{id}/false-alarm` | Dismiss hazard with required written reason + audit log |
| `GET` | `/api/dashboard/stats` | Live DB-derived KPIs and analytics aggregates |
| `GET` | `/api/model/metrics` | Model evaluation metrics and calibration curve |
| `PATCH` | `/api/model/threshold` | Update review threshold and recompute `needs_review` |
| `GET` | `/api/audit-log` | Newest-first immutable audit entries |
