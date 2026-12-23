# URJASATHI — Stage 2 Implementation Audit

**Audit Date:** 2026-12-23  
**Team:** Code Storm — SRM University Delhi-NCR, Sonepat  
**Problem Statement:** 6 — Consumer Grievance Intelligence System (Odisha Energy Innovation Hackathon 2027)  
**Baseline Commit:** `bd9410a` (`frontend update`)  
**Confidentiality Notice:** No confidential competition dataset was opened, read, inspected, summarised, or transmitted during this audit. Only source code, configuration templates, non-sensitive docs, and synthetic test fixtures were examined.

---

## Baseline Check Results (Before Stage 2 Edits)

| Check | Command | Result |
| --- | --- | --- |
| Backend unit & API tests | `python -m unittest discover -s tests -v` | **13/13 OK** (`11.020s`) |
| Frontend TypeScript check | `npm run typecheck` | **Exit 0** (0 errors) |
| Frontend ESLint check | `npm run lint` | **Exit 0** (`No ESLint warnings or errors`) |
| Git confidentiality scan | `git ls-files` pattern check | No `.env`, `.db`, `.joblib`, `.pkl`, `.xlsx`, `.parquet`, or challenge datasets tracked. Synthetic processed splits (`backend/data/processed/*.csv`, `data_quality_report.json`, `EVALUATION_REPORT.md`, `metrics.json`) are tracked and flagged below. |
| ML Python packages | `importlib.util.find_spec` | Installed: `sklearn`, `pandas`, `numpy`, `joblib`, `scipy`, `fastapi`, `sqlalchemy`, `pydantic`, `httpx`. Not installed: `lightgbm`, `catboost`, `xgboost`, `pytest`. |

---

## Feature-by-Feature Classification

Status legend:
- **Working and verified** — Implemented and verified by an executed test in this session.
- **Implemented but unverified** — Code exists; not yet executed/verified end-to-end in this session.
- **Partially implemented** — Core piece exists, key Stage 2 requirements missing.
- **Missing** — Not yet implemented.
- **Requires external integration** — Depends on external DISCOM/SMS/hardware infrastructure not available locally.

| Area / Feature | Status | Location | Audit Notes |
| --- | --- | --- | --- |
| Next.js App Router frontend (31 routes, 4 roles) | **Working and verified** | `src/app/`, `src/components/` | Typecheck & lint pass cleanly; warm-lamp dark glassmorphic UI frozen and preserved. |
| Authentication (email/consumer no. + scrypt + HS256 JWT + `httpOnly` cookie) | **Working and verified** | `backend/app/security.py`, `backend/app/routers/auth.py`, `src/app/api/auth/*`, `src/middleware.ts` | Verified by `test_02`, `test_03`, `test_04`. |
| Role-based access control (RBAC) | **Working and verified** | `backend/app/security.py` (`require_roles`), `src/lib/rbac.ts` | Verified by `test_13`. `backend/sql/schema.sql` `CHECK` constraint was missing `'TECHNICIAN'` (flagged to fix). |
| Complaint filing & tracking (consumer) | **Working and verified** | `POST /api/complaints`, `GET /api/complaints/{id}`, `src/app/file-complaint/`, `src/app/track/[id]/` | Verified by `test_05`, `test_06`. |
| Officer review & override (`ACCEPT`/`CORRECT`/`ESCALATE`) | **Working and verified** | `POST /api/complaints/{id}/review`, `src/app/complaints/[id]/` | Verified by `test_07`. Needs separate structured `officer_feedback` table preserving original AI prediction independently. |
| False alarm dismissal with written reason | **Working and verified** | `POST /api/complaints/{id}/false-alarm` | Verified by `test_08`. |
| Dashboard KPIs & analytics | **Partially implemented** | `GET /api/dashboard/stats` | Verified by `test_09`, **but** `day_counts` uses hardcoded base offset `[2, 3, 2, 4, 3, 0, 0]` instead of deriving purely from DB records. |
| ML Core 1: Complaint classification | **Partially implemented** | `backend/ml/train.py`, `backend/app/ml/predictor.py` | Trains balanced TF-IDF + calibrated Logistic Regression on synthetic 4-class data (`artifact` verified by `test_10`). Missing subtype support, majority-class baseline, RandomForest/extra candidate comparison, and column-mapping template for confidential dataset. |
| ML Core 2: Resolving-office prediction | **Partially implemented** | `backend/app/ml/predictor.py` (`_route_office`) | Currently hardcoded feeder-keyword map only; needs configurable office mapping + ML classifier trained on permitted filing-time structured features + routing accuracy evaluation + rationale. |
| ML Core 3: Resolution-time prediction | **Partially implemented** | `backend/ml/train.py` (`HistGradientBoostingRegressor`) | Predicts filing-time duration; needs median baseline comparison, RMSE/MedAE, outlier clipping, missing-value imputation, and clear disclaimer distinguishing estimate from official commitment. |
| ML Core 4: Deadline-breach prediction | **Missing** | — | Currently heuristic threshold (`predicted_hours > sla_limit_hours`). Needs configurable SLA rules + dedicated binary breach-risk classifier evaluated on recall, precision, FP, FN. |
| Configurable challenge schema column mapping | **Missing** | — | Needs `backend/ml/column_mapping.template.json` so the team maps real columns locally without exposing them to AI tools. |
| Hidden test period guard (Feb–Mar 2026) | **Missing** | `backend/data_pipeline/` | Needs explicit cutoff flag (e.g. `--hidden-test-cutoff 2026-02-01`) excluding hidden evaluation rows completely. |
| Confidence-aware routing & threshold tuning | **Working and verified** | `PATCH /api/model/threshold`, `backend/app/ml/predictor.py` | Verified by `test_09`. Needs explicit `auto_route_eligible` flag so low-confidence cases are never auto-routed. |
| Explainable predictions (token attributions) | **Working and verified** | `backend/app/ml/predictor.py` | Returns linear `coef * tfidf` top contributions; needs structured rationale payload for category, office, time, breach risk, and review flag. |
| Safety-priority engine (`SOP-01`..`SOP-04`) | **Partially implemented** | `backend/app/ml/safety_rules.py` | Overrides low confidence (verified by `test_06`). Rules are currently hardcoded in Python; needs externalized JSON config + FP/FN evaluation helper. |
| Complaint-to-Verified-Resolution lifecycle | **Missing** | `backend/app/routers/field.py`, `backend/app/models.py` | **Critical gap:** `complete_technician_task` currently auto-closes straight to `RESOLVED` and clears `safety_flag=False`. Needs full staged lifecycle (`OPEN → AI_ANALYSED → OFFICER_REVIEW → ASSIGNED → IN_PROGRESS → FIELD_COMPLETED_PENDING_VERIFICATION → DEPARTMENT_VERIFIED → CONSUMER_CONFIRMED → RESOLVED` + `REOPENED`/`UNRESOLVED`/`UNABLE_TO_CONFIRM`/`ESCALATED`) with immutable event history and separate role-gated transitions. |
| Duplicate complaint detection | **Missing** | — | Needs configurable time-window/feeder/category/location/account candidate detection without auto-discarding records. |
| Outage & complaint clustering | **Partially implemented** | `GET /api/outages` | Only plots individual active points as circles; needs statistical multi-complaint clustering with configurable time window & haversine radius, confidence score, and officer cluster review. |
| SLA monitoring & escalation | **Partially implemented** | `backend/app/routers/dashboard.py` | Needs elapsed-time tracking, approaching-deadline warnings, separation of predicted risk vs confirmed breach, and explicit escalation endpoint & history. |
| Officer feedback loop (no auto-retraining) | **Partially implemented** | `audit_logs` | Audit logs record text diffs; needs structured `officer_feedback` table with original AI snapshot, corrected fields, override reason, role, timestamp, and `approved_for_retraining = false`. |
| Multilingual infrastructure (22 Indian languages roadmap) | **Partially implemented** | Frontend EN/HI toggles | Existing EN/HI works on selected screens; needs configurable 22-language registry (honestly marking `en` & `hi` operational and remaining 20 planned) preserving original complaint text separately from translations with zero external translation API calls. |
| Evidence & verification linkage | **Partially implemented** | `backend/app/routers/uploads.py` | Validates PNG/JPEG/WebP magic bytes & 5 MB limit (verified by `test_11`). Missing `complaint_evidence` table tying uploads to complaint ID, owner, role, upload timestamp, lifecycle stage, and verification outcome; missing `nosniff` header & upload rate/auth hygiene. |
| OTP verification | **Requires external integration** | `backend/app/routers/otp.py` | Local demo OTP flow works (verified by `test_12`), explicitly labelled `demo_mode=True`. Live SMS gateway is NOT integrated; must remain distinct from production config. |
| External DISCOM / SCADA / OMS / Billing integrations | **Requires external integration** | — | Not available locally; documented as future integration points. |
| PostgreSQL runtime verification | **Implemented but unverified** | `backend/docker-compose.yml`, `backend/sql/schema.sql` | SQLite local fallback verified; Docker/PostgreSQL not running in this environment. |
| Automated E2E tests (Playwright) | **Implemented but unverified** | `tests/e2e/` | Not re-run in this baseline turn; will be checked in Phase 9 where runtime permits. |
| Real challenge-data training & evaluation | **Missing (team-local only)** | `backend/ml/` | Must be executed locally by the team in its authorised environment; zero challenge data allowed in AI context or GitHub. |

---

## Flagged Repository Files (Do Not Inspect Confidential Data)

- `backend/data/processed/train.csv` — **Synthetic illustrative** split currently tracked in Git. Recommend team confirms no real challenge data ever lands here (`.gitignore` will be tightened).
- `backend/data/processed/validation.csv` — Same as above.
- `backend/data/processed/test.csv` — Same as above.
- `backend/ml/artifacts/metrics.json` — Synthetic metrics currently tracked in Git. Ensure real challenge-data metrics are never committed if restricted.
- `backend/ml/artifacts/model.joblib` — Already gitignored; keep excluded from Git.
- `backend/urjasathi.db` — Already gitignored; keep excluded from Git.
