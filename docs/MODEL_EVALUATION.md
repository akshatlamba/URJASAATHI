# URJASATHI — Model Evaluation Summary (Stage 2)

> **CRITICAL NOTICE — SYNTHETIC ILLUSTRATIVE DATA ONLY**  
> All metrics below were generated strictly on the **local synthetic illustrative dataset** (`backend/data/processed/`, 1,600 rows, chronological 70/15/15 split: `1120` train / `240` validation / `240` test).  
> **These figures are NOT real DISCOM performance and do NOT represent training on the confidential competition dataset.**  
> No confidential challenge dataset has been trained, evaluated, or inspected in this environment.

Source artifact: [`backend/ml/artifacts/EVALUATION_REPORT.md`](../backend/ml/artifacts/EVALUATION_REPORT.md) (`model_version: v2.5-calibrated`, trained `23 Dec 2026`).

## Task 1 — Complaint Category Classification
| Model | Val Macro F1 | Test Macro F1 |
| --- | ---: | ---: |
| `majority_baseline` | 0.1418 | 0.1471 |
| `keyword_rules` | 0.9043 | 0.8479 |
| `tfidf_logistic` | 1.0000 | 1.0000 |
| `tfidf_random_forest` | 1.0000 | 1.0000 |
| **Calibrated Logistic + SOP Guardrail** | — | **1.0000** |

*Note:* Perfect 1.000 F1 reflects clean separation in synthetic templates. Real-world noisy utility text will produce substantially lower F1 and must be evaluated locally by the team using `ml.pipeline.cli`.

## Task 2 — Resolving-Office Prediction
| Model | Val Routing Accuracy | Test Routing Accuracy |
| --- | ---: | ---: |
| `majority_baseline` | 0.2667 | 0.2583 |
| `logistic_office` (selected) | 1.0000 | 1.0000 |
| `random_forest_office` | 1.0000 | 1.0000 |

## Task 3 — Resolution-Time Prediction (Forecast, Not SLA Commitment)
| Model | Val MAE (h) | Test MAE (h) | Test RMSE (h) | Test MedAE (h) |
| --- | ---: | ---: | ---: | ---: |
| `median_baseline` | 4.809 | 4.502 | 5.365 | 3.785 |
| `ridge_regression` | 1.674 | 1.643 | 2.057 | 1.375 |
| `hist_gradient_boosting` (selected) | 1.459 | 1.426 | 1.768 | 1.300 |

## Task 4 — Deadline-Breach Risk Prediction (`Risk != Confirmed Breach`)
| Model | Precision | Recall | FP | FN |
| --- | ---: | ---: | ---: | ---: |
| `majority_baseline` | 0.0000 | 0.0000 | 0 | 72 |
| `duration_threshold_heuristic` | 0.6600 | 0.4583 | 17 | 39 |
| `random_forest_breach` | 0.5738 | 0.9722 | 52 | 2 |
| `logistic_breach` (selected) | 0.5806 | 1.0000 | 52 | 0 |

## Safety Rule & Fairness Check (Synthetic Split)
- **Safety Recall (ML only → ML + SOP):** `1.0000` → `1.0000`
- **Safety FP / FN (Guarded):** `0` / `0` (`PR-AUC = 1.0000`)
- **Per-group feeder/office fairness:** Evaluated across 8 illustrative feeders/offices (`18`–`62` test samples each); real-world fairness parity must be re-verified locally on approved utility data.

## Honest Limitations
- **Do NOT claim 95% automation accuracy** without locally evaluated real-data evidence.
- **Hidden test period (Feb–Mar 2026)** has NOT been accessed.
- **Optional libraries (`lightgbm`, `catboost`, `xgboost`)** are not installed in this environment; pipeline automatically supports `lightgbm` when installed locally.
