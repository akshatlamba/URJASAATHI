# Responsible AI, Security & Audit Checklist

Aligned with page 23 of `URJASATHI_Project_Guide.pdf`.

| Risk | Safeguard Implemented | Verification Location |
| --- | --- | --- |
| Hazard ranked too low | Written SOP rules (`SOP-01`..`SOP-04`) override low confidence; opaque red `SafetyBanner` & safety-first sorting | `backend/app/ml/safety_rules.py`, `src/components/SafetyBanner.tsx` |
| Wrong routing | Operator can override category, office, and priority via `ReviewActions`; every edit logged | `POST /api/complaints/{id}/review`, `src/components/ReviewActions.tsx` |
| Data leakage | Chronological 70/15/15 temporal split; explicit drop of `closed_by`, `resolved_at`, `resolution_notes`, etc. | `backend/data_pipeline/validate_and_preprocess.py`, `backend/ml/train.py` |
| Bias against rare areas/categories | Balanced class weights, per-class Precision/Recall/Macro F1 reported (not accuracy alone), `consumer_account` excluded from ML scoring | `backend/ml/artifacts/EVALUATION_REPORT.md`, `backend/app/ml/predictor.py` |
| Privacy & confidentiality | Local-only data pipeline and inference; zero external AI API calls; role-based route middleware | `src/middleware.ts`, `src/lib/rbac.ts` |
| Security | Salted `scrypt` password hashing, constant-time compare, HS256 JWT tokens, `httpOnly` cookie session (no `localStorage` tokens), Pydantic input validation | `backend/app/security.py`, `src/app/api/auth/*` |
| No accountability | Immutable `audit_logs` capturing prediction, model version, reviewer name, before/after state, decision, and comment | `backend/app/models.py`, `/admin/audit` |
| Unverified claims | All synthetic/demo screens, records, and metrics are labelled as **illustrative** | `IllustrativeTag`, `EVALUATION_REPORT.md`, `data_quality_report.json` |
