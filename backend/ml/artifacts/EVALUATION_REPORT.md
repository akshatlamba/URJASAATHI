# URJASATHI Model Evaluation Report (Stage 2)

> **Data Notice:** Metrics below were computed on a **SYNTHETIC ILLUSTRATIVE dataset**. Do NOT present these figures as real DISCOM performance. Execute `ml.pipeline.cli` locally on permitted utility data in your authorised environment.

- **Model Version:** `v2.5-calibrated`
- **Dataset Label:** `synthetic-v1-1600`
- **Trained On:** 23 Dec 2026
- **Train / Validation / Test Rows:** `1120` / `240` / `240`
- **Leakage Guardrail:** Post-closure fields and `consumer_account` excluded before fitting.

## Task 1: Complaint Category Classification

| Model | Val Macro F1 | Test Macro F1 |
| --- | ---: | ---: |
| `keyword_rules` | 0.9043 | 0.8479 |
| `majority_baseline` | 0.1418 | 0.1471 |
| `tfidf_logistic` | 1.0000 | 1.0000 |
| `tfidf_random_forest` | 1.0000 | 1.0000 |
| `tfidf_lightgbm` | 1.0000 | 1.0000 |
| **Calibrated Logistic + SOP Rules (Active)** | — | **1.0000** |

- **Guarded Test Accuracy:** `1.0000`
- **Safety Recall (ML only vs ML + SOP):** `1.0000` → `1.0000`
- **Safety FP / FN (Guarded):** `0` / `0`
- **Safety PR-AUC:** `1.0000`

### Per-Class Report (Test Set)

| Category | Precision | Recall | F1 | Support |
| --- | ---: | ---: | ---: | ---: |
| `SUPPLY` | 1.000 | 1.000 | 1.000 | 100 |
| `BILLING` | 1.000 | 1.000 | 1.000 | 62 |
| `METER` | 1.000 | 1.000 | 1.000 | 54 |
| `SAFETY` | 1.000 | 1.000 | 1.000 | 24 |

## Task 2: Resolving-Office Prediction

- **Selected Model:** `logistic_office`

| Model | Val Routing Accuracy | Test Routing Accuracy |
| --- | ---: | ---: |
| `majority_baseline` | 0.2667 | 0.2583 |
| `logistic_office` | 1.0000 | 1.0000 |
| `random_forest_office` | 1.0000 | 1.0000 |

## Task 3: Resolution-Time Prediction (Estimate, Not SLA Commitment)

- **Selected Model:** `hist_gradient_boosting`

| Model | Val MAE (h) | Test MAE (h) | Test RMSE (h) | Test MedAE (h) |
| --- | ---: | ---: | ---: | ---: |
| `median_baseline` | 4.809 | 4.502 | 5.365 | 3.785 |
| `ridge_regression` | 1.674 | 1.643 | 2.057 | 1.375 |
| `hist_gradient_boosting` | 1.459 | 1.426 | 1.768 | 1.300 |

## Task 4: Deadline-Breach Risk Prediction (Risk != Confirmed Breach)

- **Selected Model:** `logistic_breach`

| Model | Precision | Recall | FP | FN |
| --- | ---: | ---: | ---: | ---: |
| `duration_threshold_heuristic` | 0.6600 | 0.4583 | 17 | 39 |
| `majority_baseline` | 0.0000 | 0.0000 | 0 | 72 |
| `logistic_breach` | 0.5806 | 1.0000 | 52 | 0 |
| `random_forest_breach` | 0.5738 | 0.9722 | 52 | 2 |

## Per-Group Fairness Check (Feeder / Office)

| Group | Samples | Accuracy | Safety Recall |
| --- | ---: | ---: | ---: |
| `HSR Billing Cell` | 62 | 1.000 | n/a |
| `11 kV Indiranagar Feeder` | 31 | 1.000 | 1.000 |
| `33/11 kV Koramangala` | 31 | 1.000 | 1.000 |
| `11 kV HSR Feeder-04` | 29 | 1.000 | 1.000 |
| `11 kV Jayanagar Feeder-07` | 23 | 1.000 | 1.000 |
| `11 kV Rai Feeder` | 23 | 1.000 | 1.000 |
| `Whitefield Feeder-4` | 23 | 1.000 | 1.000 |
| `11 kV Malleswaram Feeder-02` | 18 | 1.000 | 1.000 |
