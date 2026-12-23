# URJASATHI — ML Pipeline Guide (Stage 2)

## Modular Structure (`backend/ml/`)

| File | Purpose |
| --- | --- |
| `column_mapping.template.json` | Configurable raw-to-canonical column mapping template (do not guess confidential columns) |
| `config/sla_rules.json` | Configurable SLA thresholds, breach-risk threshold, approaching-deadline ratio, disclaimer |
| `config/office_mapping.json` | Configurable feeder/area keyword routing defaults |
| `config/safety_rules.json` | Configurable SOP safety trigger rules (`SOP-01`..`SOP-04`) and public-place terms |
| `pipeline/validation.py` | Schema mapping, deduplication, missing-value handling, outlier clipping, leakage stripping, **hidden test cutoff exclusion**, chronological split |
| `pipeline/features.py` | Filing-time-only preprocessors (excludes `consumer_account` to prevent ID bias) |
| `pipeline/models.py` | Baselines + candidate builders (optional `lightgbm` auto-detected without mandatory install) |
| `pipeline/evaluate.py` | Trains & evaluates all 4 tasks, calibration curve, safety FP/FN, per-group fairness, artifact export |
| `pipeline/cli.py` | Reproducible CLI for local authorised training |
| `train.py` | Backward-compatible entry point (`python -m ml.train`) |

## Four Core Prediction Tasks

1. **Complaint Classification (+ optional Subtype):** Majority baseline vs keyword rules vs TF-IDF + Logistic Regression vs Random Forest (+ optional LightGBM) → calibrated logistic active head + SOP safety guardrail. Metrics: Macro F1, Accuracy, per-class Precision/Recall/F1, Confusion Matrix, Safety PR-AUC.
2. **Resolving-Office Prediction:** Majority baseline vs Logistic Regression vs Random Forest on filing-time text + feeder + area + category + hour/weekday. Metrics: Routing Accuracy (val & test).
3. **Resolution-Time Estimation:** Median baseline vs Ridge Regression vs `HistGradientBoostingRegressor` with outlier clipping and median imputation. Metrics: MAE, RMSE, MedAE. **Explicit disclaimer:** Forecast only, not an official SLA commitment.
4. **Deadline-Breach Risk Prediction:** Duration-threshold heuristic baseline vs Logistic Regression vs Random Forest binary classifier. Metrics: Precision, Recall, FP, FN. **Explicit distinction:** Predicted risk ≠ confirmed elapsed SLA breach.

## Authorised Local Training Commands (Team Environment ONLY)

> **CONFIDENTIALITY WARNING:** Run real challenge-data training exclusively on your authorised local machine. Do NOT upload datasets, derived stats, screenshots, or `.joblib` weights to GitHub or external AI services.

### 1. Synthetic smoke test (safe for repo / CI)
```powershell
Set-Location C:\projects\URJASAATHI\backend
python -m ml.train
```

### 2. Real local dataset training (using your private mapping copy)
```powershell
Set-Location C:\projects\URJASAATHI\backend
Copy-Item ml\column_mapping.template.json ml\local_mapping.json
# Edit ml\local_mapping.json locally to match your approved dataset column names.
python -m ml.pipeline.cli `
  --input C:\secure-local\your_approved_dataset.csv `
  --mapping ml\local_mapping.json `
  --hidden-test-cutoff 2026-02-01T00:00:00+05:30 `
  --processed-dir data\local_processed `
  --out ml\local_artifacts `
  --version v2.6-local-team `
  --dataset-label local-authorised-dev
```

### Expected Output Artifacts (written to `--out`)
- `model.joblib` — Versioned multi-task bundle (gitignored — NEVER commit!)
- `metrics.json` — Backward-compatible metrics JSON + `stage2_tasks` benchmarks
- `EVALUATION_REPORT.md` — Per-task benchmark tables, per-class report, safety FP/FN, fairness check
- `data_quality_report.json` (in `--processed-dir`) — Row counts, duplicates dropped, hidden-test rows excluded, leakage columns stripped (zero raw records printed)

## Deletion Compliance Reminder
Delete any restricted competition dataset copies and challenge-trained model artifacts in accordance with the organisers' deadline (**31 January 2027**).
