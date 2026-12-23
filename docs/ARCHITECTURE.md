# URJASATHI — System Architecture (Stage 2)

**Team:** Code Storm — SRM University Delhi-NCR, Sonepat  
**Problem Statement:** 6 — Consumer Grievance Intelligence System  
**Core Theme:** *From Complaint Registration to AI-Powered, Accountable and Verified Resolution.*

## High-Level Architecture

```text
[ Consumer / Operator / Technician / Admin ]
                │  HTTPS (Browser / Mobile)
                ▼
[ Next.js 15 App Router Frontend (31 routes) ]
   ├── Frozen warm-lamp glassmorphic UI (no redesign)
   ├── httpOnly session cookie auth (no localStorage tokens)
   ├── Role-based middleware (src/middleware.ts)
   └── Same-origin proxy (/api/proxy/* -> Bearer JWT forwarding)
                │
                ▼
[ FastAPI Backend (backend/app/) ]
   ├── Security headers middleware + CORS + scrypt/HS256 JWT + RBAC
   ├── Auth router (/auth/login, /auth/me, /api/users)
   ├── Complaints & Review router (/api/complaints, /review, /false-alarm)
   ├── Verified Lifecycle router (/history, /transition, /assign, /verify, /confirm, /reopen, /escalate, /evidence)
   ├── Intelligence router (/duplicates, /clusters, /sla/summary, /feedback, /languages)
   ├── Dashboard & Governance routers (/dashboard/stats, /model/metrics, /model/threshold, /audit-log)
   ├── Field router (/interruptions, /outages, /notifications, /technician/tasks/{id}/complete)
   ├── Uploads & OTP routers (/uploads/photo w/ magic-byte validation, /otp/send & /verify [demo_mode])
   └── Local ML Predictor (backend/app/ml/predictor.py + safety_rules.py)
                │
                ▼
[ SQLAlchemy ORM + Additive Migrations ]
   ├── Local dev: SQLite (backend/urjasathi.db)
   └── Target prod: PostgreSQL 16+ (backend/docker-compose.yml, backend/sql/schema.sql)
```

## Offline Local ML Architecture (`backend/ml/pipeline/`)

- **Strictly local execution** — zero external AI APIs or cloud ML services.
- **Configurable schema mapping:** `backend/ml/column_mapping.template.json`
- **Externalized domain configs:** `sla_rules.json`, `office_mapping.json`, `safety_rules.json`
- **Leakage & hidden-test guard:** `validation.py` strips post-closure fields, drops `consumer_account`, and excludes any rows on/after `--hidden-test-cutoff` (e.g. `2026-02-01`).
- **Four Core Prediction Heads:**
  1. Category & subtype classification (majority baseline, keyword rules, TF-IDF + Logistic, Random Forest, optional LightGBM)
  2. Resolving-office routing (configurable feeder map + structured+text classifier)
  3. Resolution-time estimation (median baseline, Ridge, HistGradientBoostingRegressor)
  4. Deadline-breach risk classification (duration heuristic baseline, Logistic, Random Forest)
- **Safety Guardrail Overlay:** `SOP-01`..`SOP-04` override low confidence and never get silently suppressed.

## Complaint-to-Verified-Resolution Lifecycle

```text
OPEN → AI_ANALYSED → OFFICER_REVIEW → ASSIGNED → IN_PROGRESS
     → FIELD_COMPLETED_PENDING_VERIFICATION (technician stops here; NEVER auto-closes!)
     → DEPARTMENT_VERIFIED (operator/admin only)
     → CONSUMER_CONFIRMED → RESOLVED
```

Branching states: `ESCALATED`, `UNRESOLVED`, `UNABLE_TO_CONFIRM`, `REOPENED` (all preserving full immutable history in `complaint_events`).

## Data Confidentiality Boundary

- Challenge datasets, extracts, derived statistics, logs, and challenge-trained model artifacts remain exclusively in the team's authorised local environment and are gitignored.
- No external AI, translation, SMS, or cloud ML service receives complaint text or dataset records.
