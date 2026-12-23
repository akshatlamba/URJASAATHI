"""
Stage 2 Multi-Task Training, Chronological Evaluation & Artifact Packaging.

Trains and compares baselines + candidates for all 4 core prediction tasks:
1. Complaint category & subtype classification
2. Resolving-office routing prediction
3. Resolution-time regression (MAE, RMSE, MedAE)
4. SLA deadline-breach risk classification (recall, precision, FP, FN, PR-AUC)

Also runs:
- Explicit SOP safety-rule guardrail comparison (raw ML vs ML + SOP, FP/FN)
- Probability calibration curve
- Per-group (feeder/office) fairness check
- Versioned artifact export (`model.joblib`, `metrics.json`, `EVALUATION_REPORT.md`)
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.ml.safety_rules import evaluate_safety_rules

from .features import (
    ensure_structured_columns,
    make_breach_preprocessor,
    make_office_preprocessor,
    make_time_preprocessor,
)
from .models import (
    available_optional_libraries,
    build_breach_candidates,
    build_category_candidates,
    build_office_candidates,
    build_time_candidates,
)

LABELS = ["SUPPLY", "BILLING", "METER", "SAFETY"]

_BASELINE_LEXICON: dict[str, list[str]] = {
    "SAFETY": ["spark", "sparking", "hanging", "wire", "shock", "smoke", "fire", "pillar"],
    "BILLING": ["bill", "invoice", "tariff", "deposit", "overcharge", "slab", "net-metering"],
    "METER": ["meter", "lcd", "blank", "seal", "terminal", "prepaid", "reading"],
    "SUPPLY": ["power", "supply", "outage", "transformer", "tripped", "voltage", "cable", "blackout"],
}


def _keyword_baseline_predict(text: str) -> str:
    tokens = set(re.findall(r"[a-z0-9\-]+", str(text).lower()))
    best_cat = "SUPPLY"
    best_hits = -1
    for cat in LABELS:
        hits = sum(1 for kw in _BASELINE_LEXICON[cat] if kw in tokens)
        if hits > best_hits:
            best_hits = hits
            best_cat = cat
    return best_cat


def _safe_cv_folds(y: Any, max_folds: int = 3) -> int:
    counts = y.value_counts()
    if len(counts) < 2:
        return 0
    min_count = int(counts.min())
    return min(max_folds, min_count) if min_count >= 2 else 0


def train_and_evaluate_stage2(
    processed_dir: Path,
    out_dir: Path,
    model_version: str = "v2.5-calibrated",
    dataset_label: str = "synthetic-v1-1600",
    is_synthetic: bool = True,
) -> dict[str, Any]:
    import joblib
    import numpy as np
    import pandas as pd
    from sklearn.calibration import CalibratedClassifierCV, calibration_curve
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import (
        accuracy_score,
        average_precision_score,
        classification_report,
        confusion_matrix,
        f1_score,
        mean_absolute_error,
        median_absolute_error,
        precision_score,
        recall_score,
        root_mean_squared_error,
    )

    train_df = ensure_structured_columns(pd.read_csv(processed_dir / "train.csv"))
    val_df = ensure_structured_columns(pd.read_csv(processed_dir / "validation.csv"))
    test_df = ensure_structured_columns(pd.read_csv(processed_dir / "test.csv"))

    # ------------------------------------------------------------------
    # TASK 1: Complaint Category (+ optional Subtype) Classification
    # ------------------------------------------------------------------
    kw_test_preds = [_keyword_baseline_predict(t) for t in test_df["text"]]
    kw_val_preds = [_keyword_baseline_predict(t) for t in val_df["text"]]
    kw_test_f1 = float(f1_score(test_df["category"], kw_test_preds, average="macro", labels=LABELS, zero_division=0))
    kw_val_f1 = float(f1_score(val_df["category"], kw_val_preds, average="macro", labels=LABELS, zero_division=0))

    vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=4000, sublinear_tf=True)
    X_train_text = vectorizer.fit_transform(train_df["text"])
    X_val_text = vectorizer.transform(val_df["text"])
    X_test_text = vectorizer.transform(test_df["text"])

    cat_benchmarks: dict[str, dict[str, float]] = {
        "keyword_rules": {"val_macro_f1": round(kw_val_f1, 4), "test_macro_f1": round(kw_test_f1, 4)}
    }
    fitted_cat_models: dict[str, Any] = {}
    for name, model in build_category_candidates().items():
        model.fit(X_train_text, train_df["category"])
        v_pred = model.predict(X_val_text)
        t_pred = model.predict(X_test_text)
        cat_benchmarks[name] = {
            "val_macro_f1": round(float(f1_score(val_df["category"], v_pred, average="macro", labels=LABELS, zero_division=0)), 4),
            "test_macro_f1": round(float(f1_score(test_df["category"], t_pred, average="macro", labels=LABELS, zero_division=0)), 4),
        }
        fitted_cat_models[name] = model

    # Linear explainer weights kept for exact coef * tfidf attributions
    lr_explainer = fitted_cat_models["tfidf_logistic"]
    lr_test_f1 = cat_benchmarks["tfidf_logistic"]["test_macro_f1"]

    folds = _safe_cv_folds(train_df["category"], max_folds=3)
    if folds >= 2:
        calibrated_clf = CalibratedClassifierCV(
            LogisticRegression(max_iter=1000, class_weight="balanced", alpha=1.0 / 1.5, random_state=42),
            cv=folds,
            method="sigmoid",
        )
    else:
        calibrated_clf = LogisticRegression(max_iter=1000, class_weight="balanced", alpha=1.0 / 1.5, random_state=42)
    calibrated_clf.fit(X_train_text, train_df["category"])

    cal_probs = calibrated_clf.predict_proba(X_test_text)
    cal_classes = [str(c) for c in calibrated_clf.classes_]
    raw_test_preds = [cal_classes[int(np.argmax(row))] for row in cal_probs]
    max_conf = np.max(cal_probs, axis=1)

    guarded_preds = [
        "SAFETY" if evaluate_safety_rules(txt) is not None else pred
        for txt, pred in zip(test_df["text"], raw_test_preds)
    ]

    model_b_f1 = float(f1_score(test_df["category"], guarded_preds, average="macro", labels=LABELS, zero_division=0))
    model_b_acc = float(accuracy_score(test_df["category"], guarded_preds))

    safety_true = (test_df["category"] == "SAFETY").astype(int).to_numpy()
    safety_pred_raw = np.array([1 if p == "SAFETY" else 0 for p in raw_test_preds])
    safety_pred_guarded = np.array([1 if p == "SAFETY" else 0 for p in guarded_preds])
    safety_recall_raw = float(recall_score(safety_true, safety_pred_raw, zero_division=0))
    safety_recall_guarded = float(recall_score(safety_true, safety_pred_guarded, zero_division=0))
    safety_fp_rules = int(np.sum((safety_true == 0) & (safety_pred_guarded == 1)))
    safety_fn_rules = int(np.sum((safety_true == 1) & (safety_pred_guarded == 0)))
    missed_urgent_raw = int(np.sum((safety_true == 1) & (safety_pred_raw == 0)))
    missed_urgent_guarded = safety_fn_rules

    cm = confusion_matrix(test_df["category"], guarded_preds, labels=LABELS).tolist()
    per_class = classification_report(
        test_df["category"],
        guarded_preds,
        labels=LABELS,
        output_dict=True,
        zero_division=0,
    )

    safety_ap = 0.0
    if "SAFETY" in cal_classes and int(safety_true.sum()) > 0:
        s_idx = cal_classes.index("SAFETY")
        safety_ap = float(average_precision_score(safety_true, cal_probs[:, s_idx]))

    correct_binary = (np.array(raw_test_preds) == test_df["category"].to_numpy()).astype(int)
    if len(np.unique(correct_binary)) > 1:
        prob_true, prob_pred = calibration_curve(correct_binary, max_conf, n_bins=5, strategy="quantile")
        cal_points = [
            {"mean_predicted": round(float(mp), 2), "fraction_positive": round(float(fp), 2)}
            for fp, mp in zip(prob_true, prob_pred)
        ]
    else:
        cal_points = [
            {"mean_predicted": round(float(np.mean(max_conf)), 2), "fraction_positive": round(float(np.mean(correct_binary)), 2)}
        ]

    # Optional subtype classifier (only if multiple distinct subtypes exist)
    subtype_clf = None
    subtype_accuracy: float | None = None
    if train_df["subtype"].nunique() >= 2:
        subtype_clf = LogisticRegression(max_iter=800, class_weight="balanced", random_state=42)
        subtype_clf.fit(X_train_text, train_df["subtype"])
        sub_preds = subtype_clf.predict(X_test_text)
        subtype_accuracy = round(float(accuracy_score(test_df["subtype"], sub_preds)), 4)

    # ------------------------------------------------------------------
    # TASK 2: Resolving-Office Routing Prediction
    # ------------------------------------------------------------------
    office_preprocessor = make_office_preprocessor()
    office_cols = ["text", "feeder", "area", "category", "filing_hour", "filing_weekday"]
    X_train_off = office_preprocessor.fit_transform(train_df[office_cols])
    X_val_off = office_preprocessor.transform(val_df[office_cols])
    X_test_off = office_preprocessor.transform(test_df[office_cols])

    office_benchmarks: dict[str, dict[str, float]] = {}
    best_office_name = "logistic_office"
    best_office_val = -1.0
    office_clf: Any = None
    for name, model in build_office_candidates().items():
        model.fit(X_train_off, train_df["office"])
        val_acc = float(accuracy_score(val_df["office"], model.predict(X_val_off)))
        test_acc = float(accuracy_score(test_df["office"], model.predict(X_test_off)))
        office_benchmarks[name] = {"val_accuracy": round(val_acc, 4), "test_accuracy": round(test_acc, 4)}
        if name != "majority_baseline" and val_acc > best_office_val:
            best_office_val = val_acc
            best_office_name = name
            office_clf = model

    # ------------------------------------------------------------------
    # TASK 3: Resolution-Time Regression Prediction
    # ------------------------------------------------------------------
    time_preprocessor = make_time_preprocessor()
    time_cols = ["filing_hour", "filing_weekday", "sla_limit_hours", "category", "feeder"]
    X_train_time = time_preprocessor.fit_transform(train_df[time_cols])
    X_val_time = time_preprocessor.transform(val_df[time_cols])
    X_test_time = time_preprocessor.transform(test_df[time_cols])

    y_train_time = np.clip(train_df["actual_hours"].to_numpy(dtype=float), 0.1, 168.0)
    y_val_time = np.clip(val_df["actual_hours"].to_numpy(dtype=float), 0.1, 168.0)
    y_test_time = np.clip(test_df["actual_hours"].to_numpy(dtype=float), 0.1, 168.0)

    time_benchmarks: dict[str, dict[str, float]] = {}
    best_time_mae_val = float("inf")
    best_time_name = "hist_gradient_boosting"
    time_regressor: Any = None
    for name, reg in build_time_candidates().items():
        reg.fit(X_train_time, y_train_time)
        v_pred = np.clip(reg.predict(X_val_time), 0.5, 168.0)
        t_pred = np.clip(reg.predict(X_test_time), 0.5, 168.0)
        v_mae = float(mean_absolute_error(y_val_time, v_pred))
        t_mae = float(mean_absolute_error(y_test_time, t_pred))
        t_rmse = float(root_mean_squared_error(y_test_time, t_pred))
        t_medae = float(median_absolute_error(y_test_time, t_pred))
        time_benchmarks[name] = {
            "val_mae": round(v_mae, 3),
            "test_mae": round(t_mae, 3),
            "test_rmse": round(t_rmse, 3),
            "test_medae": round(t_medae, 3),
        }
        if name != "median_baseline" and v_mae < best_time_mae_val:
            best_time_mae_val = v_mae
            best_time_name = name
            time_regressor = reg

    pred_hours = np.clip(time_regressor.predict(X_test_time), 0.5, 168.0)
    time_mae = float(mean_absolute_error(y_test_time, pred_hours))

    test_eval = test_df.copy()
    test_eval["predicted_hours"] = pred_hours
    test_eval["chunk"] = pd.qcut(np.arange(len(test_eval)), q=min(6, len(test_eval)), labels=False)
    pva_points = [
        {
            "period": f"Batch {int(idx) + 1}",
            "predicted_hours": round(float(grp["predicted_hours"].mean()), 2),
            "actual_hours": round(float(grp["actual_hours"].mean()), 2),
        }
        for idx, grp in test_eval.groupby("chunk")
    ]

    # ------------------------------------------------------------------
    # TASK 4: Deadline-Breach Risk Prediction (Binary Classifier)
    # ------------------------------------------------------------------
    breach_preprocessor = make_breach_preprocessor()
    breach_cols = ["filing_hour", "filing_weekday", "sla_limit_hours", "category", "feeder"]
    X_train_br = breach_preprocessor.fit_transform(train_df[breach_cols])
    X_test_br = breach_preprocessor.transform(test_df[breach_cols])
    y_train_br = train_df["sla_breached"].to_numpy(dtype=int)
    y_test_br = test_df["sla_breached"].to_numpy(dtype=int)

    # Heuristic baseline from predicted_hours > sla_limit_hours
    heur_pred_br = (pred_hours > test_df["sla_limit_hours"].to_numpy(dtype=float)).astype(int)
    breach_benchmarks: dict[str, dict[str, float | int]] = {
        "duration_threshold_heuristic": {
            "precision": round(float(precision_score(y_test_br, heur_pred_br, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test_br, heur_pred_br, zero_division=0)), 4),
            "fp": int(np.sum((y_test_br == 0) & (heur_pred_br == 1))),
            "fn": int(np.sum((y_test_br == 1) & (heur_pred_br == 0))),
        }
    }

    breach_clf: Any = None
    best_breach_f1 = -1.0
    best_breach_name = "duration_threshold_heuristic"
    if len(np.unique(y_train_br)) >= 2:
        for name, clf in build_breach_candidates().items():
            clf.fit(X_train_br, y_train_br)
            b_pred = clf.predict(X_test_br)
            prec = float(precision_score(y_test_br, b_pred, zero_division=0))
            rec = float(recall_score(y_test_br, b_pred, zero_division=0))
            f1_b = float(f1_score(y_test_br, b_pred, zero_division=0))
            breach_benchmarks[name] = {
                "precision": round(prec, 4),
                "recall": round(rec, 4),
                "f1": round(f1_b, 4),
                "fp": int(np.sum((y_test_br == 0) & (b_pred == 1))),
                "fn": int(np.sum((y_test_br == 1) & (b_pred == 0))),
            }
            if name != "majority_baseline" and f1_b > best_breach_f1:
                best_breach_f1 = f1_b
                best_breach_name = name
                breach_clf = clf

    # Per-group fairness check (feeder / office)
    group_col = "feeder" if "feeder" in test_df.columns else "office"
    group_metrics: list[dict[str, Any]] = []
    grp_eval = test_df.copy()
    grp_eval["_pred"] = guarded_preds
    for grp_name, sub in grp_eval.groupby(group_col):
        grp_acc = float(accuracy_score(sub["category"], sub["_pred"]))
        gs_true = (sub["category"] == "SAFETY").astype(int)
        gs_pred = (sub["_pred"] == "SAFETY").astype(int)
        gs_rec = float(recall_score(gs_true, gs_pred, zero_division=0)) if int(gs_true.sum()) > 0 else None
        group_metrics.append(
            {
                "group": str(grp_name),
                "count": int(len(sub)),
                "accuracy": round(grp_acc, 3),
                "safety_recall": round(gs_rec, 3) if gs_rec is not None else None,
            }
        )
    group_metrics.sort(key=lambda g: g["count"], reverse=True)

    # Save versioned artifact bundle (backward-compatible keys + Stage 2 extensions)
    out_dir.mkdir(parents=True, exist_ok=True)
    bundle = {
        "model_version": model_version,
        "vectorizer": vectorizer,
        "linear_explainer": lr_explainer,
        "calibrated_clf": calibrated_clf,
        "subtype_clf": subtype_clf,
        "office_preprocessor": office_preprocessor,
        "office_clf": office_clf,
        "office_model_name": best_office_name,
        "time_preprocessor": time_preprocessor,
        "time_regressor": time_regressor,
        "time_model_name": best_time_name,
        "breach_preprocessor": breach_preprocessor,
        "breach_clf": breach_clf,
        "breach_model_name": best_breach_name,
        "labels": LABELS,
        "optional_libraries": available_optional_libraries(),
    }
    joblib.dump(bundle, out_dir / "model.joblib")

    trained_date = datetime.now(timezone.utc).strftime("%d %b %Y")
    metrics: dict[str, Any] = {
        "model_version": model_version,
        "dataset_version": dataset_label,
        "last_trained": trained_date,
        "confidence_threshold": 0.75,
        "macro_f1": round(model_b_f1, 2),
        "safety_recall": round(safety_recall_guarded, 2),
        "time_mae_hours": round(time_mae, 2),
        "override_rate_pct": 0.0,
        "missed_urgent_count": missed_urgent_guarded,
        "model_comparison": [
            {"name": "Baseline (Keyword Rules)", "macro_f1": round(kw_test_f1, 2), "active": False},
            {"name": "Model A (TF-IDF + Logistic)", "macro_f1": round(lr_test_f1, 2), "active": False},
            {"name": f"Model B (Calibrated + SOP-01)", "macro_f1": round(model_b_f1, 2), "active": True},
        ],
        "predicted_vs_actual": pva_points,
        "confusion_matrix": {"labels": LABELS, "matrix": cm},
        "calibration_curve": cal_points,
        "stage2_tasks": {
            "is_synthetic_data": is_synthetic,
            "category_classification": cat_benchmarks,
            "subtype_accuracy": subtype_accuracy,
            "office_routing": {
                "selected_model": best_office_name,
                "benchmarks": office_benchmarks,
            },
            "resolution_time": {
                "selected_model": best_time_name,
                "benchmarks": time_benchmarks,
            },
            "deadline_breach": {
                "selected_model": best_breach_name,
                "benchmarks": breach_benchmarks,
            },
            "safety_rules": {
                "recall_ml_only": round(safety_recall_raw, 4),
                "recall_with_sop_rules": round(safety_recall_guarded, 4),
                "missed_urgent_ml_only": missed_urgent_raw,
                "missed_urgent_with_sop_rules": missed_urgent_guarded,
                "false_positives_guarded": safety_fp_rules,
                "false_negatives_guarded": safety_fn_rules,
                "pr_auc": round(safety_ap, 4),
            },
            "group_fairness": group_metrics,
        },
    }
    (out_dir / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    # Emit honest Markdown evaluation report
    notice = (
        "> **Data Notice:** Metrics below were computed on a **SYNTHETIC ILLUSTRATIVE dataset**. "
        "Do NOT present these figures as real DISCOM performance. Execute `ml.pipeline.cli` locally "
        "on permitted utility data in your authorised environment."
        if is_synthetic
        else "> **Data Notice:** Metrics below were generated locally on an authorised dataset. "
        "Do NOT commit restricted dataset statistics to public repositories."
    )
    lines = [
        "# URJASATHI Model Evaluation Report (Stage 2)",
        "",
        notice,
        "",
        f"- **Model Version:** `{model_version}`",
        f"- **Dataset Label:** `{dataset_label}`",
        f"- **Trained On:** {trained_date}",
        f"- **Train / Validation / Test Rows:** `{len(train_df)}` / `{len(val_df)}` / `{len(test_df)}`",
        "- **Leakage Guardrail:** Post-closure fields and `consumer_account` excluded before fitting.",
        "",
        "## Task 1: Complaint Category Classification",
        "",
        "| Model | Val Macro F1 | Test Macro F1 |",
        "| --- | ---: | ---: |",
    ]
    for m_name, scores in cat_benchmarks.items():
        lines.append(f"| `{m_name}` | {scores['val_macro_f1']:.4f} | {scores['test_macro_f1']:.4f} |")
    lines.extend([
        f"| **Calibrated Logistic + SOP Rules (Active)** | — | **{model_b_f1:.4f}** |",
        "",
        f"- **Guarded Test Accuracy:** `{model_b_acc:.4f}`",
        f"- **Safety Recall (ML only vs ML + SOP):** `{safety_recall_raw:.4f}` → `{safety_recall_guarded:.4f}`",
        f"- **Safety FP / FN (Guarded):** `{safety_fp_rules}` / `{safety_fn_rules}`",
        f"- **Safety PR-AUC:** `{safety_ap:.4f}`",
        "",
        "### Per-Class Report (Test Set)",
        "",
        "| Category | Precision | Recall | F1 | Support |",
        "| --- | ---: | ---: | ---: | ---: |",
    ])
    for lbl in LABELS:
        row = per_class[lbl]
        lines.append(f"| `{lbl}` | {row['precision']:.3f} | {row['recall']:.3f} | {row['f1-score']:.3f} | {int(row['support'])} |")

    lines.extend([
        "",
        "## Task 2: Resolving-Office Prediction",
        "",
        f"- **Selected Model:** `{best_office_name}`",
        "",
        "| Model | Val Routing Accuracy | Test Routing Accuracy |",
        "| --- | ---: | ---: |",
    ])
    for m_name, scores in office_benchmarks.items():
        lines.append(f"| `{m_name}` | {scores['val_accuracy']:.4f} | {scores['test_accuracy']:.4f} |")

    lines.extend([
        "",
        "## Task 3: Resolution-Time Prediction (Estimate, Not SLA Commitment)",
        "",
        f"- **Selected Model:** `{best_time_name}`",
        "",
        "| Model | Val MAE (h) | Test MAE (h) | Test RMSE (h) | Test MedAE (h) |",
        "| --- | ---: | ---: | ---: | ---: |",
    ])
    for m_name, scores in time_benchmarks.items():
        lines.append(f"| `{m_name}` | {scores['val_mae']:.3f} | {scores['test_mae']:.3f} | {scores['test_rmse']:.3f} | {scores['test_medae']:.3f} |")

    lines.extend([
        "",
        "## Task 4: Deadline-Breach Risk Prediction (Risk != Confirmed Breach)",
        "",
        f"- **Selected Model:** `{best_breach_name}`",
        "",
        "| Model | Precision | Recall | FP | FN |",
        "| --- | ---: | ---: | ---: | ---: |",
    ])
    for m_name, scores in breach_benchmarks.items():
        lines.append(f"| `{m_name}` | {scores['precision']:.4f} | {scores['recall']:.4f} | {scores['fp']} | {scores['fn']} |")

    if group_metrics:
        lines.extend([
            "",
            "## Per-Group Fairness Check (Feeder / Office)",
            "",
            "| Group | Samples | Accuracy | Safety Recall |",
            "| --- | ---: | ---: | ---: |",
        ])
        for g in group_metrics:
            sr = f"{g['safety_recall']:.3f}" if g["safety_recall"] is not None else "n/a"
            lines.append(f"| `{g['group']}` | {g['count']} | {g['accuracy']:.3f} | {sr} |")

    lines.append("")
    (out_dir / "EVALUATION_REPORT.md").write_text("\n".join(lines), encoding="utf-8")
    return metrics
