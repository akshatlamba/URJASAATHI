# URJASATHI Frozen API Contract

Source of truth:
- Frontend types: [`src/lib/types.ts`](../src/lib/types.ts)
- Backend schemas: [`backend/app/schemas.py`](../backend/app/schemas.py)

## Authentication
- `POST /auth/login`
  - Request: `{ "email": string, "password": string, "role": "CONSUMER" | "OPERATOR" | "ADMIN" }`
  - Success `200`: `{ "user": User, "token": string, "expires_at": ISO-8601 }`
  - Errors:
    - `401`: `{ "detail": "Incorrect email or password" }`
    - `403`: `{ "detail": "This account is not an Operator account" }` (role mismatch)
- `GET /auth/me` (`Authorization: Bearer <token>`) → `200 User` | `401`
- `GET /api/users` → `200 User[]`

## Complaints & Human Review
- `POST /api/complaints`
  - Request: `{ text, consumer_account, category_hint?, phone?, location?, photo_count? }`
  - Response `201`: `Complaint`
- `GET /api/complaints`
  - Query params: `status`, `category`, `priority`, `safety_only`, `needs_review_only`, `office`, `search`
  - Always sorted: `safety_flag desc`, `sla_risk desc`, `submitted_at asc`
  - Response `200`: `Complaint[]`
- `GET /api/complaints/{id}` → `200 Complaint` | `404`
- `POST /api/complaints/{id}/review`
  - Request: `{ complaint_id?, action: "ACCEPT" | "CORRECT" | "ESCALATE", category?, office?, priority?, comment? }`
  - Response `200`: updated `Complaint` (and appends an immutable `AuditLogEntry`)
- `POST /api/complaints/{id}/false-alarm`
  - Request: `{ reason: string }` (min length 3)
  - Response `200`: updated `Complaint` (clears `safety_flag`, closes as `RESOLVED`, logs audit entry)

## Analytics & Governance
- `GET /api/dashboard/stats` → `DashboardStats` (derived live from database)
- `GET /api/model/metrics` → `ModelMetrics` (serves `backend/ml/artifacts/metrics.json` when trained)
- `PATCH /api/model/threshold` → `{ confidence_threshold: 0.50..0.90 }` (recomputes `needs_review` for `OPEN` complaints)
- `GET /api/audit-log` → `AuditLogEntry[]` (newest first)
- `GET /health` → `{ status, service, version, database, model_version }`
