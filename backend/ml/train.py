"""
URJASATHI Offline Training, Calibration & Evaluation Pipeline.

Strictly follows the Team Code Storm project guide:
- Uses ONLY permitted local processed splits (`data/processed/train.csv`,
  `validation.csv`, `test.csv`).
- Filing-time features ONLY (post-closure fields already stripped by validator).
- Benchmarks:
    1. Baseline: Simple Keyword Rules
    2. Model A: Balanced TF-IDF + Logistic Regression (linear explainer weights)
    3. Model B: Calibrated Logistic + HistGradientBoosting Time Regressor
- Emits:
    * backend/ml/artifacts/model.joblib
    * backend/ml/artifacts/metrics.json (served by GET /api/model/metrics)
    * backend/ml/artifacts/EVALUATION_REPORT.md

Run:
    python -m ml.train
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path

from app.ml.safety_rules import evaluate_safety_rules

BACKEND_ROOT = Path(__file__).resolve().parent.parent
PROCESSED_DIR = BACKEND_ROOT / "data" / "processed"
ARTIFACTS_DIR = Path(__file__).resolve().parent / "artifacts"
LABELS = ["SUPPLY", "BILLING", "METER", "SAFETY"]

_BASELINE_LEXICON: dict[str, list[str]] = {
    "SAFETY": ["spark", "sparking", "hanging", "wire", "shock", "smoke", "fire", "pillar"],
    "BILLING": ["bill", "invoice", "tariff", "deposit", "overcharge", "slab", "net-metering"],
    "METER": ["meter", "lcd", "blank", "seal", "terminal", "prepaid", "reading"],
    "SUPPLY": ["power", "supply", "outage", "transformer", "tripped", "voltage", "cable", "blackout"],
}


def _baseline_predict(text: str) -> str:
    tokens = set(re.findall(r"[a-z0-9\-]+", text.lower()))
    best_cat = "SUPPLY"
    best_hits = -1
    for cat in LABELS:
        hits = sum(1 for kw in _BASELINE_LEXICON[cat] if kw in tokens)
        if hits > best_hits:
            best_hits = hits
            best_cat = cat
    return best_cat


def train_and_evaluate(
    processed_dir: Path = PROCESSED_DIR,
    out_dir: Path = ARTIFACTS_DIR,
) -> dict:
    import joblib
    import numpy as np
    import pandas as pd
    from sklearn.calibration import CalibratedClassifierCV, calibration_curve
    from sklearn.compose import ColumnTransformer
    from sklearn.ensemble import HistGradientBoostingRegressor
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import (
        accuracy_score,
        average_precision_score,
        classification_report,
        confusion_matrix,
        f1_score,
        mean_absolute_error,
        precision_recall_curve,
        recall_score,
    )
    from sklearn.preprocessing import OneHotEncoder

    train_df = pd.read_csv(processed_dir / "train.csv")
    val_df = pd.read_csv(processed_dir / "validation.csv")
    test_df = pd.read_csv(processed_dir / "test.csv")

    # 1. Baseline: Keyword rules on validation + test
    base_val_preds = [_baseline_predict(t) for t in val_df["text"]]
    base_test_preds = [_baseline_predict(t) for t in test_df["text"]]
    base_f1 = float(f1_score(test_df["category"], base_test_preds, average="macro", labels=LABELS))
    base_val_f1 = float(f1_score(val_df["category"], base_val_preds, average="macro", labels=LABELS))

    # 2. Model A: Balanced TF-IDF + Logistic Regression (also provides exact token attributions)
    vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=4000, sublinear_tf=True)
    X_train_text = vectorizer.fit_transform(train_df["text"])
    X_val_text = vectorizer.transform(val_df["text"])
    X_test_text = vectorizer.transform(test_df["text"])

    lr_model = LogisticRegression(max_iter=1000, class_weight="balanced", alpha=1.0 / 1.5, random_state=42)
    lr_model.fit(X_train_text, train_df["category"])

    lr_val_preds = lr_model.predict(X_val_text)
    lr_val_f1 = float(f1_score(val_df["category"], lr_val_preds, average="macro", labels=LABELS))
    lr_test_preds = lr_model.predict(X_test_text)
    lr_test_f1 = float(f1_score(test_df["category"], lr_test_preds, average="macro", labels=LABELS))

    # 3. Model B: Calibrated Logistic (sigmoid on train CV) + SOP safety guardrail
    calibrated_clf = CalibratedClassifierCV(
        LogisticRegression(max_iter=1000, class_weight="balanced", alpha=1.0 / 1.5, random_state=42),
        cv=3,
        method="sigmoid",
    )
    calibrated_clf.fit(X_train_text, train_df["category"])

    cal_probs = calibrated_clf.predict_proba(X_test_text)
    cal_classes = list(calibrated_clf.classes_)
    raw_test_preds = [cal_classes[int(np.argmax(row))] for row in cal_probs]
    max_conf = np.max(cal_probs, axis=1)

    # Apply explicit written SOP safety rules on top of ML predictions
    guarded_preds = [
        "SAFETY" if evaluate_safety_rules(txt) is not None else pred
        for txt, pred in zip(test_df["text"], raw_test_preds)
    ]

    model_b_f1 = float(f1_score(test_df["category"], guarded_preds, average="macro", labels=LABELS))
    model_b_acc = float(accuracy_score(test_df["category"], guarded_preds))
    safety_true = (test_df["category"] == "SAFETY").astype(int).to_numpy()
    safety_pred_raw = np.array([1 if p == "SAFETY" else 0 for p in raw_test_preds])
    safety_pred_guarded = np.array([1 if p == "SAFETY" else 0 for p in guarded_preds])
    safety_recall_raw = float(recall_score(safety_true, safety_pred_raw, zero_division=0))
    safety_recall_guarded = float(recall_score(safety_true, safety_pred_guarded, zero_division=0))
    missed_urgent_raw = int(np.sum((safety_true == 1) & (safety_pred_raw == 0)))
    missed_urgent_guarded = int(np.sum((safety_true == 1) & (safety_pred_guarded == 0)))

    cm = confusion_matrix(test_df["category"], guarded_preds, labels=LABELS).tolist()
    per_class_report = classification_report(
        test_df["category"],
        guarded_preds,
        labels=LABELS,
        output_dict=True,
        zero_division=0,
    )

    # Precision-Recall curve & AP for rare SAFETY hazard class
    safety_idx = cal_classes.index("SAFETY")
    safety_probs = cal_probs[:, safety_idx]
    safety_ap = float(average_precision_score(safety_true, safety_probs))
    pr_prec, pr_rec, _pr_thr = precision_recall_curve(safety_true, safety_probs)
    pr_sample_idx = np.linspace(0, len(pr_prec) - 1, min(8, len(pr_prec))).astype(int)
    pr_points = [
        {"recall": round(float(pr_rec[i]), 3), "precision": round(float(pr_prec[i]), 3)}
        for i in pr_sample_idx
    ]

    # Per-group (feeder/office) fairness & bias check (slide 23 safeguard)
    group_col = "feeder" if "feeder" in test_df.columns else ("recommended_office" if "recommended_office" in test_df.columns else None)
    group_metrics: list[dict] = []
    if group_col:
        grp_eval = test_df.copy()
        grp_eval["_pred"] = guarded_preds
        for grp_name, sub in grp_eval.groupby(group_col):
            grp_acc = float(accuracy_score(sub["category"], sub["_pred"]))
            grp_safety_true = (sub["category"] == "SAFETY").astype(int)
            grp_safety_pred = (sub["_pred"] == "SAFETY").astype(int)
            grp_safety_rec = (
                float(recall_score(grp_safety_true, grp_safety_pred, zero_division=0))
                if int(grp_safety_true.sum()) > 0
                else None
            )
            group_metrics.append(
                {
                    "group": str(grp_name),
                    "count": int(len(sub)),
                    "accuracy": round(grp_acc, 3),
                    "safety_recall": round(grp_safety_rec, 3) if grp_safety_rec is not None else None,
                }
            )
        group_metrics.sort(key=lambda g: g["count"], reverse=True)

    # Calibration curve (top-class correctness vs predicted confidence)
    correct_binary = (np.array(raw_test_preds) == test_df["category"].to_numpy()).astype(int)
    prob_true, prob_pred = calibration_curve(correct_binary, max_conf, n_bins=5, strategy="quantile")
    cal_points = [
        {
            "mean_predicted": round(float(mp), 2),
            "fraction_positive": round(float(fp), 2),
        }
        for fp, mp in zip(prob_true, prob_pred)
    ]

    # 4. Resolution-time Regressor (filing-time features ONLY)
    time_features = ["filing_hour", "filing_weekday", "sla_limit_hours", "category"]
    time_preprocessor = ColumnTransformer(
        transformers=[
            ("num", "passthrough", ["filing_hour", "filing_weekday", "sla_limit_hours"]),
            ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["category"]),
        ]
    )
    X_train_time = time_preprocessor.fit_transform(train_df[time_features])
    X_test_time = time_preprocessor.transform(test_df[time_features])

    time_regressor = HistGradientBoostingRegressor(
        max_depth=4,
        max_iter=150,
        learning_rate=0.08,
        random_state=42,
    )
    time_regressor.fit(X_train_time, train_df["actual_hours"].to_numpy())
    pred_hours = np.clip(time_regressor.predict(X_test_time), 0.5, 72.0)
    time_mae = float(mean_absolute_error(test_df["actual_hours"].to_numpy(), pred_hours))

    # Weekly predicted vs actual across chronological test window
    test_eval = test_df.copy()
    test_eval["predicted_hours"] = pred_hours
    test_eval["chunk"] = pd.qcut(np.arange(len(test_eval)), q=min(6, len(test_eval)), labels=False)
    pva_points = []
    for idx, grp in test_eval.groupby("chunk"):
        pva_points.append(
            {
                "period": f"Batch {int(idx) + 1}",
                "predicted_hours": round(float(grp["predicted_hours"].mean()), 2),
                "actual_hours": round(float(grp["actual_hours"].mean()), 2),
            }
        )

    out_dir.mkdir(parents=True, exist_ok=True)
    bundle = {
        "model_version": "v2.5-calibrated",
        "vectorizer": vectorizer,
        "linear_explainer": lr_model,
        "calibrated_clf": calibrated_clf,
        "time_preprocessor": time_preprocessor,
        "time_regressor": time_regressor,
        "labels": LABELS,
    }
    joblib.dump(bundle, out_dir / "model.joblib")

    trained_date = datetime.now(timezone.utc).strftime("%d %b %Y")
    metrics = {
        "model_version": "v2.5-calibrated",
        "dataset_version": "synthetic-v1-1600",
        "last_trained": trained_date,
        "confidence_threshold": 0.75,
        "macro_f1": round(model_b_f1, 2),
        "safety_recall": round(safety_recall_guarded, 2),
        "time_mae_hours": round(time_mae, 2),
        "override_rate_pct": 0.0,
        "missed_urgent_count": missed_urgent_guarded,
        "model_comparison": [
            {"name": "Baseline (Keyword Rules)", "macro_f1": round(base_f1, 2), "active": False},
            {"name": "Model A (TF-IDF + Logistic)", "macro_f1": round(lr_test_f1, 2), "active": False},
            {"name": "Model B (Calibrated + SOP-01)", "macro_f1": round(model_b_f1, 2), "active": True},
        ],
        "predicted_vs_actual": pva_points,
        "confusion_matrix": {"labels": LABELS, "matrix": cm},
        "calibration_curve": cal_points,
    }
    (out_dir / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    # Write honest, reproducible evaluation report
    lines = [
        "# URJASATHI Model Evaluation Report",
        "",
        "> **Data Notice:** Metrics below were computed on a **SYNTHETIC ILLUSTRATIVE dataset**",
        "> (`backend/data/processed/`, 1,600 rows, chronological 70/15/15 split). Replace with",
        "> permitted local utility data before claiming real-world accuracy.",
        "",
        f"- **Model Version:** `v2.5-calibrated`",
        f"- **Trained On:** {trained_date}",
        f"- **Train / Validation / Test Rows:** `{len(train_df)}` / `{len(val_df)}` / `{len(test_df)}`",
        "- **Leakage Guardrail:** Post-closure fields (`closed_by`, `resolved_at`, `resolution_notes`) excluded before splitting.",
        "",
        "## Model Comparison (Unseen Temporal Test Set)",
        "",
        "| Model | Val Macro F1 | Test Macro F1 |",
        "| --- | ---: | ---: |",
        f"| Baseline (Keyword Rules) | {base_val_f1:.3f} | {base_f1:.3f} |",
        f"| Model A (Balanced TF-IDF + Logistic) | {lr_val_f1:.3f} | {lr_test_f1:.3f} |",
        f"| **Model B (Calibrated + SOP Guardrail)** | — | **{model_b_f1:.3f}** |",
        "",
        "## Safety & SLA Metrics",
        "",
        f"- **Test Accuracy (Guarded):** `{model_b_acc:.3f}`",
        f"- **Safety Recall (ML only):** `{safety_recall_raw:.3f}` (missed urgent: `{missed_urgent_raw}`)",
        f"- **Safety Recall (ML + SOP Rules):** `{safety_recall_guarded:.3f}` (missed urgent: `{missed_urgent_guarded}`)",
        f"- **Safety Average Precision (PR-AUC):** `{safety_ap:.3f}` ({len(pr_points)} curve checkpoints)",
        f"- **Resolution Time MAE (`HistGradientBoostingRegressor`):** `{time_mae:.2f} hours`",
        "",
        "## Per-Class Report (Test Set)",
        "",
        "| Category | Precision | Recall | F1 | Support |",
        "| --- | ---: | ---: | ---: | ---: |",
    ]
    for lbl in LABELS:
        row = per_class_report[lbl]
        lines.append(
            f"| `{lbl}` | {row['precision']:.3f} | {row['recall']:.3f} | {row['f1-score']:.3f} | {int(row['support'])} |"
        )
    if group_metrics:
        lines.extend(
            [
                "",
                "## Per-Group Fairness & Bias Check",
                "",
                "| Group (Feeder / Office) | Samples | Accuracy | Safety Recall |",
                "| --- | ---: | ---: | ---: |",
            ]
        )
        for g in group_metrics:
            sr = f"{g['safety_recall']:.3f}" if g["safety_recall"] is not None else "n/a"
            lines.append(f"| `{g['group']}` | {g['count']} | {g['accuracy']:.3f} | {sr} |")
    lines.append("")
    (out_dir / "EVALUATION_REPORT.md").write_text("\n".join(lines), encoding="utf-8")

    print(f"Trained & evaluated v2.5-calibrated -> macro_f1={model_b_f1:.3f}, safety_recall={safety_recall_guarded:.3f}, time_mae={time_mae:.2f}h")
    return metrics


if __name__ == "__main__":
    train_and_evaluate()
