# URJASATHI Model Evaluation Report

> **Data Notice:** Metrics below were computed on a **SYNTHETIC ILLUSTRATIVE dataset**
> (`backend/data/processed/`, 1,600 rows, chronological 70/15/15 split). Replace with
> permitted local utility data before claiming real-world accuracy.

- **Model Version:** `v2.5-calibrated`
- **Trained On:** 21 Dec 2026
- **Train / Validation / Test Rows:** `1120` / `240` / `240`
- **Leakage Guardrail:** Post-closure fields (`closed_by`, `resolved_at`, `resolution_notes`) excluded before splitting.

## Model Comparison (Unseen Temporal Test Set)

| Model | Val Macro F1 | Test Macro F1 |
| --- | ---: | ---: |
| Baseline (Keyword Rules) | 0.904 | 0.848 |
| Model A (Balanced TF-IDF + Logistic) | 1.000 | 1.000 |
| **Model B (Calibrated + SOP Guardrail)** | — | **1.000** |

## Safety & SLA Metrics

- **Test Accuracy (Guarded):** `1.000`
- **Safety Recall (ML only):** `1.000` (missed urgent: `0`)
- **Safety Recall (ML + SOP Rules):** `1.000` (missed urgent: `0`)
- **Safety Average Precision (PR-AUC):** `1.000` (8 curve checkpoints)
- **Resolution Time MAE (`HistGradientBoostingRegressor`):** `1.42 hours`

## Per-Class Report (Test Set)

| Category | Precision | Recall | F1 | Support |
| --- | ---: | ---: | ---: | ---: |
| `SUPPLY` | 1.000 | 1.000 | 1.000 | 100 |
| `BILLING` | 1.000 | 1.000 | 1.000 | 62 |
| `METER` | 1.000 | 1.000 | 1.000 | 54 |
| `SAFETY` | 1.000 | 1.000 | 1.000 | 24 |

## Per-Group Fairness & Bias Check

| Group (Feeder / Office) | Samples | Accuracy | Safety Recall |
| --- | ---: | ---: | ---: |
| `HSR Billing Cell` | 62 | 1.000 | n/a |
| `11 kV Indiranagar Feeder` | 31 | 1.000 | 1.000 |
| `33/11 kV Koramangala` | 31 | 1.000 | 1.000 |
| `11 kV HSR Feeder-04` | 29 | 1.000 | 1.000 |
| `11 kV Jayanagar Feeder-07` | 23 | 1.000 | 1.000 |
| `11 kV Rai Feeder` | 23 | 1.000 | 1.000 |
| `Whitefield Feeder-4` | 23 | 1.000 | 1.000 |
| `11 kV Malleswaram Feeder-02` | 18 | 1.000 | 1.000 |
