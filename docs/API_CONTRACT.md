# URJASATHI API Contract (Stage 2)

Source of truth:
- Frontend types: [`src/lib/types.ts`](../src/lib/types.ts)
- Backend schemas: [`backend/app/schemas.py`](../backend/app/schemas.py)
- Proxy allowlist: [`src/app/api/proxy/[...path]/route.ts`](../src/app/api/proxy/%5B...path%5D/route.ts)

All existing Stage 1 endpoints and response shapes are preserved unchanged; Stage 2 additions are strictly additive.

## Authentication & Users
- `POST /auth/login` — `{ email, password, role: CONSUMER|OPERATOR|TECHNICIAN|ADMIN }` → `{ user, token, expires_at }` (`401` bad password, `403` role mismatch)
- `GET /auth/me` (Bearer JWT) → `User`
- `GET /api/users` (`ADMIN`) → `User[]`

## Complaints & Human Review
- `POST /api/complaints` — `{ text, consumer_account, category_hint?, phone?, location?, photo_count?, photo_url?, original_language? }` → `201 Complaint` (includes additive `lifecycle_stage`, `original_text`, `original_language`, `ai_original_*`, `ai_subtype`, `breach_probability`, `auto_route_eligible`, `estimate_disclaimer`)
- `GET /api/complaints` — Query: `status`, `category`, `priority`, `safety_only`, `needs_review_only`, `office`, `search` (sorted safety-first, SLA risk desc, waiting asc)
- `GET /api/complaints/{id}` → `Complaint`
- `POST /api/complaints/{id}/review` (`OPERATOR|ADMIN`) — records `audit_logs`, `complaint_events`, and structured `officer_feedback` (`approved_for_retraining=false`)
- `POST /api/complaints/{id}/false-alarm` (`OPERATOR|ADMIN`) — requires written `reason` (min 3 chars)

## Verified Resolution Lifecycle & Evidence (Stage 2)
- `GET /api/complaints/{id}/history` → `{ complaint_id, current_stage, coarse_status, reopen_count, verification_outcome, events[] }`
- `POST /api/complaints/{id}/transition` (`CONSUMER|TECHNICIAN|OPERATOR|ADMIN`, validated by state machine + RBAC)
- `POST /api/complaints/{id}/assign` (`OPERATOR|ADMIN`) — `{ assigned_to, notes? }` → `ASSIGNED`
- `POST /api/technician/tasks/{id}/complete` (`TECHNICIAN|ADMIN`) — `{ notes, proof_photo_url?, checklist_completed[] }` → **`FIELD_COMPLETED_PENDING_VERIFICATION`** (never auto-closes to `RESOLVED`, keeps `safety_flag` intact!)
- `POST /api/complaints/{id}/verify` (`OPERATOR|ADMIN`) — `{ outcome: VERIFIED|REJECTED_NEEDS_REWORK, notes, evidence_ref?, clear_safety_flag? }` → `DEPARTMENT_VERIFIED` or rework `IN_PROGRESS`
- `POST /api/complaints/{id}/confirm` (`CONSUMER|OPERATOR|ADMIN`, consumer ownership checked) — `{ outcome: CONFIRMED|UNRESOLVED|UNABLE_TO_CONFIRM, notes?, evidence_ref? }` (requires `DEPARTMENT_VERIFIED`)
- `POST /api/complaints/{id}/reopen` (`CONSUMER|OPERATOR|ADMIN`, consumer ownership checked) — `{ reason, evidence_ref? }` → `REOPENED` (increments `reopen_count`, preserves all prior history)
- `POST /api/complaints/{id}/escalate` (`OPERATOR|ADMIN`) — `{ reason, office? }` → `ESCALATED`
- `GET /api/complaints/{id}/evidence` → evidence list
- `POST /api/complaints/{id}/evidence` (`CONSUMER|TECHNICIAN|OPERATOR|ADMIN`) — links uploaded asset metadata to complaint & lifecycle stage

## Intelligence, SLA, Feedback & Languages (Stage 2)
- `GET /api/complaints/{id}/duplicates` (`OPERATOR|ADMIN`) — Query: `time_window_hours`, `radius_km`, `min_score` (never auto-discards!)
- `GET /api/intelligence/duplicates` (`OPERATOR|ADMIN`) — all candidate pairs with officer review status
- `POST /api/intelligence/duplicates/review` (`OPERATOR|ADMIN`) — `{ item_key, decision: CONFIRMED|DISMISSED|NEEDS_FIELD_CHECK, notes? }`
- `GET /api/intelligence/clusters` (`OPERATOR|ADMIN`) — statistical cluster candidates (explicitly labelled not proof of confirmed outage)
- `POST /api/intelligence/clusters/review` (`OPERATOR|ADMIN`) — `{ item_key, decision, notes? }`
- `GET /api/sla/summary` (`OPERATOR|ADMIN`) — separates `confirmed_breached`, `approaching_deadline`, and `predicted_high_risk`
- `GET /api/feedback` (`OPERATOR|ADMIN`) — structured officer override log (`approved_for_retraining=false`)
- `GET /api/languages` — configurable 22-scheduled-Indian-languages registry (`en`/`hi` `operational`; remaining `planned`)

## Analytics, Governance, Field, Uploads & OTP
- `GET /api/dashboard/stats` (`OPERATOR|ADMIN`) — derived purely from database records
- `GET /api/model/metrics` (`OPERATOR|ADMIN`) — serves `metrics.json` when available
- `PATCH /api/model/threshold` (`ADMIN`) — `{ confidence_threshold: 0.50..0.90 }`
- `GET /api/audit-log` (`ADMIN`)
- `GET /api/interruptions`, `GET /api/outages`, `GET /api/notifications`
- `POST /api/uploads/photo` (magic-byte validated JPEG/PNG/WebP, 5 MB limit) & `GET /api/uploads/{filename}` (`X-Content-Type-Options: nosniff`)
- `POST /api/otp/send`, `POST /api/otp/verify` (local prototype `demo_mode=true`; returns `503` when `ALLOW_DEMO_OTP=false`)
- `GET /health`

## Frontend Integration Notes (UI Frozen)
Existing screens remain frozen and continue consuming existing fields. Future optional UI panels can bind directly to:
- Complaint detail page (`/complaints/[id]`): `/history`, `/duplicates`, `/evidence`, `/assign`, `/verify`
- Consumer tracking page (`/track/[id]`): `/history`, `/confirm`, `/reopen`
- Operator outage monitoring (`/outage-monitoring`): `/intelligence/clusters`, `/sla/summary`
- Admin governance (`/admin/model`): `/feedback`, `stage2_tasks` inside `/api/model/metrics`
