# URJASATHI — Safe Content Brief for 4-Page Technical Note

> **Confidentiality Check:** Contains **zero** confidential challenge records, dataset rows, statistics, screenshots, or restricted model outputs. Safe for team drafting of the final submission note.

## Header
- **Project:** URJASATHI — *From Complaint Registration to AI-Powered, Accountable and Verified Resolution*
- **Competition:** Odisha Energy Innovation Hackathon 2027 — Problem Statement 6 (Consumer Grievance Intelligence System)
- **Team:** Code Storm — SRM University Delhi-NCR, Sonepat

## 1. Problem & Core Motivation
Distribution utilities receive high volumes of heterogeneous grievances spanning supply interruptions, voltage fluctuations, metering defects, billing disputes, and urgent safety hazards. Manual triage risks delayed hazard escalation, misrouted tickets, premature closures without consumer verification, and unmeasured SLA risk.

## 2. System Architecture & Human-in-the-Loop Design
- **Frontend:** Next.js App Router (31 routes across 4 role-based portals: Consumer, Operator, Field Technician, Admin), `httpOnly` cookie sessions, role middleware, English/Hindi UI with a configurable 22-scheduled-Indian-languages registry.
- **Backend:** FastAPI + SQLAlchemy (SQLite local dev / PostgreSQL target schema), scrypt password hashing, HS256 JWT tokens, RBAC (`require_roles`), security response headers, magic-byte validated evidence uploads.
- **Local Privacy Boundary:** Zero external AI, translation, or cloud ML APIs; all training and inference execute locally inside the team's authorised environment.

## 3. Four-Task Modular ML Pipeline (`backend/ml/pipeline/`)
1. **Complaint Classification (+ optional Subtype):** Benchmarks majority-class and keyword baselines against TF-IDF + Logistic Regression, Random Forest, and optional LightGBM, producing calibrated probabilities and linear token-level attributions (`coef × tfidf`).
2. **Resolving-Office Prediction:** Configurable feeder/area mapping combined with a structured+text classifier evaluated on routing accuracy.
3. **Resolution-Time Prediction:** Median baseline vs Ridge Regression vs `HistGradientBoostingRegressor` with outlier clipping and median imputation (MAE, RMSE, MedAE); explicitly presented as a *forecast, not an official SLA commitment*.
4. **Deadline-Breach Risk Prediction:** Duration-threshold heuristic vs calibrated binary classifier (Precision, Recall, FP, FN); explicitly distinguishes *predicted risk* from *confirmed elapsed SLA breach*.

**Leakage & Temporal Integrity:** Configurable schema-mapping template (`column_mapping.template.json`), explicit drop of post-closure fields and `consumer_account`, chronological 70/15/15 split, and `--hidden-test-cutoff` guard excluding the hidden Feb–Mar 2026 evaluation window.

## 4. Safety-First & Differentiating Capabilities
- **Safety Guardrail (`SOP-01`..`SOP-04`):** Externalized written rules override low model confidence so electrical hazards (sparking poles, hanging wires, fires, shock risks) always surface first under human review.
- **Complaint-to-Verified-Resolution Lifecycle:** Immutable stage history (`complaint_events`) enforcing strict separation between field submission (`FIELD_COMPLETED_PENDING_VERIFICATION`), department verification (`DEPARTMENT_VERIFIED`), consumer confirmation (`CONSUMER_CONFIRMED` → `RESOLVED`), and authorised reopening (`REOPENED`).
- **Duplicate Detection & Statistical Outage Clustering:** Configurable time/feeder/proximity grouping that *never* auto-discards complaints and labels clusters as *pattern candidates requiring officer review*.
- **Structured Feedback Loop:** Preserves original AI prediction vs officer decision in `officer_feedback` with `approved_for_retraining = false` (no unreviewed auto-retraining).

## 5. Honest Verification & Current Scope
- Automated test suite: **18/18 backend tests passing**, frontend `typecheck`, `lint`, and `build` verified.
- ML evaluation included in the repository reflects **synthetic illustrative fixtures only**; authorised local challenge-data training metrics must be filled in privately by the team before final submission.
- External SMS OTP gateways, DISCOM SCADA/OMS/Billing feeds, and PostgreSQL deployment are documented as future integration points.
- All restricted competition datasets and challenge-trained artifacts are gitignored and scheduled for deletion by **31 January 2027**.
