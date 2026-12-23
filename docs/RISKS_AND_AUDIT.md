# Responsible AI, Security & Audit Checklist (Stage 2)

Aligned with competition confidentiality requirements and Responsible AI safeguards.

| Risk Area | Safeguard Implemented | Verification Location | Status |
| --- | --- | --- | --- |
| Hazard ranked too low | Externalized SOP rules (`SOP-01`..`SOP-04`) override low confidence; safety-first sorting; opaque red `SafetyBanner`; FP/FN helper | `backend/ml/config/safety_rules.json`, `backend/app/ml/safety_rules.py` | Verified (`test_06`, `test_stage2.test_01`) |
| Premature job closure | Field completion sets `FIELD_COMPLETED_PENDING_VERIFICATION`; `safety_flag` preserved until separate `DEPARTMENT_VERIFIED` and `CONSUMER_CONFIRMED` | `backend/app/lifecycle.py`, `backend/app/routers/field.py`, `lifecycle.py` | Verified (`test_stage2.test_03`) |
| Wrong AI routing / silent overrides | Low-confidence cases flagged `auto_route_eligible=false`; original AI prediction preserved separately from officer decision in `officer_feedback` (`approved_for_retraining=false`) | `backend/app/models.py`, `backend/app/routers/complaints.py` | Verified (`test_stage2.test_03`) |
| Data leakage & hidden test contamination | Chronological 70/15/15 split; strips post-closure fields & `consumer_account`; enforces `--hidden-test-cutoff` (e.g. `2026-02-01`) | `backend/ml/pipeline/validation.py` | Verified (`test_stage2.test_02`) |
| Bias against rare areas/categories | Balanced class weights; per-class P/R/F1, macro F1, PR-AUC, and per-feeder/office fairness check | `backend/ml/pipeline/evaluate.py` | Verified (synthetic split) |
| Challenge data confidentiality | Zero external AI/translation/SMS calls; strengthened `.gitignore` for raw/local datasets, extracts, `.joblib`, `.pkl`, `.db`, `.env`, logs | `.gitignore`, `docs/ML_PIPELINE.md` | Enforced |
| Authentication & RBAC | Salted `scrypt` password hashing, constant-time compare, HS256 JWT, `httpOnly` cookie session (no `localStorage` tokens), `require_roles()` on protected routes, consumer ownership checks on confirm/reopen/evidence | `backend/app/security.py`, `src/middleware.ts`, `lifecycle.py` | Verified (`test_13`, `test_stage2.test_03`) |
| Upload & HTTP security | Magic-byte MIME validation (JPEG/PNG/WebP), 5 MB limit, UUID filenames, regex path guard, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` | `backend/app/routers/uploads.py`, `backend/app/main.py` | Verified (`test_11`, `test_stage2.test_05`) |
| OTP demo vs production separation | `demo_mode=true` explicitly labelled; setting `APP_ENV=production` / `ALLOW_DEMO_OTP=false` disables demo code return (`503`) | `backend/app/config.py`, `backend/app/routers/otp.py` | Implemented |
| Unverified claims | Synthetic datasets/metrics labelled illustrative; 22-language registry marks only `en`/`hi` operational; statistical clusters carry *"not proof of confirmed outage"* notice | `IllustrativeTag`, `EVALUATION_REPORT.md`, `languages.json`, `intelligence.py` | Verified (`test_stage2.test_04`) |

## Known Security & Prototype Limitations
- **Default dev secret:** `AUTH_SECRET_KEY` defaults to a local development string; MUST be replaced via environment variable in production.
- **In-memory OTP store:** Local prototype stores OTP hashes in process memory (single-worker); production requires Redis/DB + a live SMS gateway integration.
- **Unauthenticated read on `/api/complaints`:** Retained intentionally for backward compatibility with consumer tracking/tests; production deployment should scope consumer reads strictly by verified session or tracking token.
- **Photo uploads:** Stored on local disk (`backend/uploads/`); production requires private object storage + malware scanning. Uploaded photos are NOT used as ML training inputs.
- **SQLite vs PostgreSQL:** SQLite verified locally; PostgreSQL (`backend/sql/schema.sql`) awaits runtime verification when Docker/Postgres is available.
- **Deletion Deadline:** Delete restricted challenge datasets and challenge-trained model artifacts in accordance with the organisers' **31 January 2027** deadline.
