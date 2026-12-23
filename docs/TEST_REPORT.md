# URJASATHI — Stage 2 Test Report

**Execution Date:** 2026-12-23  
**Environment:** Windows PowerShell 5.1, Python `3.13.16`, Node `v24.21.0`  
**Data Used:** Isolated temporary SQLite databases & **synthetic illustrative fixtures only** (zero confidential challenge records).

## Executed Automated Tests

### 1. Backend Regression Suite (`backend/tests/test_api.py`)
Command: `python -m unittest discover -s tests -v`  
Result: **13/13 PASS**
- `test_01_health` — ok
- `test_02_auth_login_success_and_me` — ok
- `test_03_auth_consumer_number_login` — ok
- `test_04_auth_wrong_password_and_role_mismatch` — ok
- `test_05_list_complaints_sorted_safety_first` — ok
- `test_06_submit_safety_complaint_overrides_confidence` — ok
- `test_07_review_escalation_writes_audit_log` — ok
- `test_08_false_alarm_requires_reason` — ok
- `test_09_dashboard_stats_and_model_metrics` — ok
- `test_10_trained_artifact_serving_and_fallback_reasons` — ok
- `test_11_photo_upload_and_fetch` — ok
- `test_12_otp_send_and_verify` — ok
- `test_13_rbac_rejects_unauthenticated_and_wrong_role` — ok

### 2. Backend Stage 2 Suite (`backend/tests/test_stage2.py`)
Result: **5/5 PASS** (Total: **18/18 OK in `5.025s`**)
- `test_01_four_prediction_capabilities_and_safety_metrics` — ok (verifies category, subtype, office, duration forecast, breach probability, disclaimer, safety TP/FP/FN/recall)
- `test_02_column_mapping_and_hidden_test_cutoff_guard` — ok (verifies schema mapping, leakage column drop, duplicate removal, and Feb–Mar 2026 cutoff exclusion)
- `test_03_full_verified_resolution_and_reopen_lifecycle` — ok (verifies Hindi Unicode filing, officer feedback with `approved_for_retraining=false`, assignment, technician stopped at `FIELD_COMPLETED_PENDING_VERIFICATION` with `safety_flag` preserved, consumer blocked from `/verify` `403`, premature `/confirm` blocked `409`, department verification, consumer confirmation → `RESOLVED`, reopening preserving full history, and linked evidence)
- `test_04_duplicates_clusters_sla_and_languages` — ok (verifies duplicate candidates, statistical cluster notice & review, SLA confirmed vs predicted separation, 22+ language registry with only `en`/`hi` operational)
- `test_05_security_headers_and_template_loads` — ok (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, column-mapping template load)

### 3. ML Training Pipeline (`python -m ml.train`)
Result: **PASS (exit 0, zero warnings)**
- Emitted `backend/ml/artifacts/model.joblib`, `metrics.json`, `EVALUATION_REPORT.md`
- Synthetic split (`1120` / `240` / `240`) — see `docs/MODEL_EVALUATION.md`

### 4. Additive Local SQLite Migration Check
Result: **PASS (`Migration OK; columns added: 15`)** — preserved existing local `urjasathi.db` records without dropping tables.

### 5. Frontend Checks
- `npm run typecheck`: **PASS (exit 0, 0 errors)**
- `npm run lint`: **PASS (exit 0, 0 warnings/errors)**
- `npm run build`: **PASS (exit 0, 31/31 static & dynamic routes compiled cleanly in `27s`, Middleware `35.1 kB`)**

## Tests Not Run in This Environment (With Reason)
- **PostgreSQL runtime test:** Docker Desktop Linux engine is unavailable locally; SQL DDL (`backend/sql/schema.sql`) was updated and reviewed statically.
- **Live SMS OTP delivery:** No external SMS gateway configured; prototype uses `demo_mode=true` (disabled in production via `ALLOW_DEMO_OTP=false`).
- **Confidential challenge dataset training/evaluation:** Prohibited in external AI context; must be executed locally by the team via `docs/ML_PIPELINE.md`.
- **Playwright full E2E suite:** Not re-run in this turn (previously verified `8/8` and responsive `overflow=0` across Consumer, Operator mobile, Technician desktop, and Welcome `/` views).
