# URJASAATHI

**Your Intelligent Electricity Grievance Companion** — *Team Code Storm*

> **Project Status:** Full-stack prototype implemented — Next.js frontend (App Router, strict TypeScript, Tailwind CSS, Zustand, Plotly, Playwright) + FastAPI backend in [`backend/`](backend/) (SQLAlchemy 2.x, PostgreSQL / SQLite local fallback, scrypt + HS256 JWT auth, explicit SOP safety rules, local filing-time ML triage, and audit logging). Switch `NEXT_PUBLIC_USE_MOCKS=false` to connect the UI directly to FastAPI.

---

## Running the Frontend Locally

### Prerequisites
- Node.js 20+ and npm 10+
- Google Chrome (used by Playwright E2E tests via `channel: "chrome"`)

### 1. Install & Configure
```bash
npm install
```
Environment variables live in `.env.local` (see `.env.example`):
```env
NEXT_PUBLIC_USE_MOCKS=true
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 2. Development & Production Commands
```bash
# Start development server (http://localhost:3000)
npm run dev

# Type-check & lint
npm run typecheck
npm run lint

# Build & run production server
npm run build
npm run start

# Run Playwright E2E + responsive checks (375 / 768 / 1280 px)
npm run test:e2e
```

### 3. Demo Credentials & Role Access (`NEXT_PUBLIC_USE_MOCKS=true`)
When mock mode is active, `/login` exposes one-click `"Use"` autofill buttons for these demo accounts (defined in [`src/lib/mocks/users.ts`](src/lib/mocks/users.ts)):

| Role | Email | Password | Details | Landing Route | Allowed Routes |
| --- | --- | --- | --- | --- | --- |
| **Consumer** | `consumer@demo.urjasathi.in` | `demo123` | Ravi Kumar (`4821 7730 15`) | `/file-complaint` | `/file-complaint`, `/track/[id]`, `/my-complaints` |
| **Operator** | `operator@demo.urjasathi.in` | `demo123` | Neha Sharma (`Sector 14 Sub-Division`) | `/dashboard` | `/dashboard`, `/queue`, `/complaints/[id]`, `/safety`, `/analytics` |
| **Admin** | `admin@demo.urjasathi.in` | `demo123` | Arjun Mehta (`System Admin`) | `/admin/model` | All Operator routes + `/admin/model`, `/admin/audit`, `/admin/users` |

Sessions are stored in an `httpOnly` cookie (`urjasathi_session`) via `/api/auth/login` and `/api/auth/logout` (8-hour expiry in mock mode; never stored in `localStorage`) and enforced by [`src/middleware.ts`](src/middleware.ts).

### 4. Switching from Mock Data & Demo Auth to the Real FastAPI Backend
All data calls go through [`src/lib/api.ts`](src/lib/api.ts) and all auth calls go through [`src/lib/auth.ts`](src/lib/auth.ts) + the Next.js `/api/auth/*` cookie handlers. Zero component changes are required to switch:
1. Update `.env.local`:
   ```env
   NEXT_PUBLIC_USE_MOCKS=false
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```
2. Restart Next.js (`npm run dev` or `npm run build && npm run start`).
3. When `NEXT_PUBLIC_USE_MOCKS=false`, the `"Illustrative data"` badge and demo credentials panel automatically hide, `/api/auth/login` forwards `POST /auth/login` (`{ email, password, role }` → `{ user, token, expires_at }`) to `NEXT_PUBLIC_API_URL`, and data requests call:
   - `POST /api/complaints` (`submitComplaint`)
   - `GET /api/complaints` (`listComplaints`)
   - `GET /api/complaints/:id` (`getComplaint`)
   - `POST /api/complaints/:id/review` (`submitReview`)
   - `POST /api/complaints/:id/false-alarm` (`dismissSafetyAlert`)
   - `GET /api/dashboard/stats` (`getDashboardStats`)
   - `GET /api/model/metrics` (`getModelMetrics`)
   - `PATCH /api/model/threshold` (`updateConfidenceThreshold`)
   - `GET /api/audit-log` (`getAuditLog`)
   - `GET /api/users` (`listUsers`)

   In the browser, non-mock API calls go through the Next.js server proxy [`src/app/api/proxy/[...path]/route.ts`](src/app/api/proxy/%5B...path%5D/route.ts), which reads the `httpOnly` `urjasathi_session` cookie and forwards `Authorization: Bearer <token>` to FastAPI without ever exposing tokens to `localStorage`.

### 5. All-in-One Full-Stack Workspace (5 Team Tracks)
| Track | Key Files |
| --- | --- |
| **Frontend (Next.js + TS + Tailwind + Plotly + Playwright)** | [`src/`](src/), [`tests/e2e/`](tests/e2e/), [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md) |
| **Backend API (FastAPI + SQLAlchemy + JWT Auth)** | [`backend/app/`](backend/app/), [`backend/tests/test_api.py`](backend/tests/test_api.py), [`backend/docker-compose.yml`](backend/docker-compose.yml) |
| **Database & Data Pipeline (PostgreSQL DDL + Validation)** | [`backend/sql/schema.sql`](backend/sql/schema.sql), [`backend/data_pipeline/`](backend/data_pipeline/) |
| **ML Training, Calibration & Serving** | [`backend/ml/train.py`](backend/ml/train.py), [`backend/ml/artifacts/EVALUATION_REPORT.md`](backend/ml/artifacts/EVALUATION_REPORT.md), [`backend/app/ml/predictor.py`](backend/app/ml/predictor.py) |
| **Product, Safety SOP, API Contract & Risk Docs** | [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md), [`docs/SAFETY_SOP.md`](docs/SAFETY_SOP.md), [`docs/RISKS_AND_AUDIT.md`](docs/RISKS_AND_AUDIT.md) |

To launch both FastAPI (`:8000`) and Next.js (`:3000`) together on Windows PowerShell:
```powershell
.\scripts\start-dev.ps1
```
Pass `-UseRealBackend:$false` to run Next.js in standalone mock mode instead.

### Implemented Routes
- **Auth:** `/login`, `/unauthorized`
- **Consumer (mobile-first, English / हिन्दी toggle):** `/file-complaint`, `/track/[id]`, `/my-complaints`
- **Operator (desktop-first):** `/dashboard`, `/queue`, `/complaints/[id]`, `/safety`, `/analytics`
- **Admin:** `/admin/model`, `/admin/audit`, `/admin/users`
- **Component Gallery:** `/dev/components` (all shared components in loaded, loading, empty, and error states)

---

## Overview

Electricity distribution utilities receive complaints across outages, billing disputes, meter issues, and electrical hazards. **URJASAATHI** is a proposed human-in-the-loop grievance triage and resolution-tracking system designed to help operators classify complaints faster, route them to the right resolving office, spot SLA deadline risks early, and escalate safety hazards immediately.

The assisted workflow does **not** replace human operators—it prepares structured predictions, explanations, and confidence scores so operators can confirm, correct, or escalate cases consistently.

### Problems Addressed (Assumptions to Validate)
- **Unclear category:** Determining what a complaint is actually about from raw consumer input.
- **Wrong desk:** Reducing costly inter-office transfers caused by misrouting.
- **Hidden urgency:** Preventing safety hazards (e.g., *"Wire hanging low"*, *"Pole near the school is sparking"*) from sitting in ordinary queues.
- **Late warning:** Detecting likely Service Level Agreement (SLA) deadline misses before deadlines pass.

---

## Proposed Capabilities

### MVP Scope (`★`)
1. **Classification (`★`)** — Suggest the complaint category.
2. **Office Routing (`★`)** — Recommend the resolving office/field unit.
3. **Resolution Time (`★`)** — Estimate expected resolution duration (in hours).
4. **SLA Risk (`★`)** — Flag likely SLA deadline misses (initially by comparing predicted resolution time against remaining SLA time; a dedicated classifier can be evaluated later).
5. **Human Review (`★`)** — Confidence-aware review panel allowing operators to **Accept**, **Correct**, or **Escalate** recommendations.

### Extended Capabilities
6. **Safety Priority** — Explicit written safety rules that trigger immediate urgent escalation regardless of model confidence (*"Safety never waits for confidence"*).
7. **Duplicate Detection** — Identify duplicate complaints (only if permitted data supports it).
8. **Explainability** — Surface SHAP-style feature contributions (e.g., influential words/fields) alongside predictions so recommendations always carry a reason.

---

## End-to-End Processing & Operator Workflow

```text
Consumer files complaint
        │
        ▼
Input validation & preprocessing (filing-time features only)
        │
        ▼
ML service: Category + Resolving Office + Resolution Time
        │
        ▼
SLA risk & written Safety Priority rules
        │
        ▼
Explanation (SHAP) + Calibrated Confidence
        │
        ▼
Operator Dashboard & Review Flow
  ├── Safety rule triggered? ──(Yes)──► Urgent: immediate human attention
  └── (No) ──► Confidence above tested threshold?
                 ├── (Yes) ──► Operator confirms / corrects / escalates
                 └── (No)  ──► Full manual review
```

- **Queue Ordering:** Safety alerts first, then SLA deadline risk, then complaint age.
- **Analytics:** Interactive views across category mix, backlog status (`Open`, `In progress`, `Resolved`), and priority load (`Urgent`, `High`, `Normal`).

---

## Planned Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Interface** | Next.js, React, TypeScript, Tailwind CSS | Consumer pages, operator dashboard, type safety, styling |
| **API** | Python, FastAPI | Business logic, endpoints, integration |
| **Data** | PostgreSQL, Pandas, NumPy | Storage, validation, cleaning, numeric processing |
| **ML** | Scikit-learn, CatBoost / LightGBM | Baselines and boosted-tree models |
| **Explainability** | SHAP | Feature contribution explanations |
| **Charts** | Plotly | Interactive analytics visualizations |
| **Testing** | Pytest, Playwright | Backend/API tests and browser end-to-end tests |

---

## Architecture & Integration Approach

```text
┌───────────────────────────┐      HTTPS / JSON      ┌───────────────────────────┐
│   Frontend (Akshat)       │ ◄────────────────────► │   Backend (Piyush)        │
│   Next.js UI & Dashboard  │                        │   FastAPI & Integration   │
└─────────────▲─────────────┘                        └──────▲─────────────▲──────┘
              │ screen designs                              │             │ features / output
┌─────────────┴─────────────┐                        ┌──────┴──────┐ ┌────┴────────────────┐
│ Product Experience        │                        │ Database    │ │ ML Service          │
│ (Ashutosh)                │                        │ (Anugrah)   │ │ (Divyansh)          │
│ Workflows & safety rules  │                        │ PostgreSQL  │ │ Classify/route/time │
└───────────────────────────┘                        └─────────────┘ └─────────────────────┘
```

**Integration principle:** *Contracts first, parallel work second.*
1. Agree upfront on data fields, API request/response contracts, and confidence/priority rules.
2. Serve hypothetical sample responses from the FastAPI backend so frontend development can proceed before trained models are wired in.

---

## ML Methodology, Evaluation & Safeguards

### Modeling & Validation Rules
- **No Data Leakage:** Use **time-aware splits** (train on older complaints, validate/test on newer ones where suitable) and **only filing-time features** (never post-filing fields such as `closed by`).
- **Baseline First:** Train and benchmark a simple baseline before moving to CatBoost or LightGBM.
- **Class Imbalance & Calibration:** Use class weights/per-class evaluation for rare categories, and calibrate probabilities on validation data before choosing review thresholds.
- **Metrics Tracked:**
  - Classification & Routing: Accuracy, Macro F1, Per-class Precision/Recall, Confusion Matrix
  - Safety & Rare SLA Breaches: Recall, Precision, Precision-Recall curve
  - Resolution Time: Mean Absolute Error (MAE in hours)
  - Human Review: Override rate, review time, missed urgent cases

### Responsible AI, Security & Audit Safeguards
- **Hazard escalation:** Written safety rules override low model confidence; operators can escalate any complaint.
- **Accountability:** Log predictions, model version, reviewer identity, corrections, and final decisions.
- **Privacy & Confidentiality:** Keep permitted data local—never send complaint data to external AI tools; enforce role-based access.
- **Security:** Authentication, encryption, input validation, and no secrets committed in code.
- **Honest Reporting:** Label all data and outputs clearly as **real** or **illustrative**; do not claim safeguards or metrics without verification.

---

## Team Structure & Responsibilities

| Member | Role | Core Deliverables |
| --- | --- | --- |
| **Piyush Kumar** | Team Lead, Backend & AI/ML Architect | Architecture, FastAPI backend, API contract, overall integration |
| **Akshat** | Frontend & Application Engineer | Next.js consumer interface and operator dashboard |
| **Anugrah** | Data Engineering & Database Engineer | PostgreSQL schema, data validation, preprocessing pipeline |
| **Divyansh** | ML Engineering & Model Evaluation | Baseline & boosted models, calibration, evaluation report |
| **Ashutosh** | Product Experience & Workflow Engineer | Wireframes, operator review flows, safety rules |

---

## Roadmap & Pre-Build Checklist

### Phases
1. **Requirements** *(All, led by Piyush)* — Agreed scope
2. **Data validation** *(Anugrah)* — Clean local data pipeline
3. **Baseline ML** *(Divyansh)* — Reference benchmark scores
4. **Improvement** *(Divyansh, Piyush)* — Tuned & calibrated model
5. **Backend + database** *(Piyush, Anugrah)* — Working FastAPI & PostgreSQL schema
6. **Frontend** *(Akshat, Ashutosh)* — Usable consumer & operator screens
7. **Integration** *(Piyush)* — End-to-end flow
8. **Testing** *(All)* — Pytest & Playwright test report
9. **Prototype** *(All)* — Working demo

### Before We Build
- [ ] Confirm hackathon rules and permitted local data use *(Piyush)*
- [ ] Agree on data fields and database schema *(Anugrah)*
- [ ] Agree on evaluation metrics and baseline *(Divyansh)*
- [ ] Sketch operator, safety, and human-review flows *(Ashutosh)*
- [ ] Set up the Next.js frontend project *(Akshat)*
- [ ] Freeze the FastAPI request/response contract *(Piyush)*

---

**Definition of Done:** Tested, documented, integrated, and clearly labelled as real or illustrative.
