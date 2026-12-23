"""
Candidate model builders for all 4 URJASATHI Stage 2 prediction tasks.

Gracefully detects optional libraries (LightGBM / CatBoost) without requiring
unavailable installs; core benchmarks run reliably on scikit-learn.
"""

from __future__ import annotations

import importlib.util
from typing import Any


def available_optional_libraries() -> dict[str, bool]:
    return {
        "lightgbm": importlib.util.find_spec("lightgbm") is not None,
        "catboost": importlib.util.find_spec("catboost") is not None,
        "xgboost": importlib.util.find_spec("xgboost") is not None,
    }


def build_category_candidates(random_state: int = 42) -> dict[str, Any]:
    from sklearn.dummy import DummyClassifier
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.linear_model import LogisticRegression

    candidates: dict[str, Any] = {
        "majority_baseline": DummyClassifier(strategy="most_frequent"),
        "tfidf_logistic": LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            alpha=1.0 / 1.5,
            random_state=random_state,
        ),
        "tfidf_random_forest": RandomForestClassifier(
            n_estimators=160,
            class_weight="balanced",
            random_state=random_state,
            n_jobs=-1,
        ),
    }

    if importlib.util.find_spec("lightgbm") is not None:
        from lightgbm import LGBMClassifier

        candidates["tfidf_lightgbm"] = LGBMClassifier(
            n_estimators=120,
            learning_rate=0.08,
            class_weight="balanced",
            random_state=random_state,
            verbosity=-1,
        )

    return candidates


def build_office_candidates(random_state: int = 42) -> dict[str, Any]:
    from sklearn.dummy import DummyClassifier
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.linear_model import LogisticRegression

    return {
        "majority_baseline": DummyClassifier(strategy="most_frequent"),
        "logistic_office": LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            alpha=1.0 / 1.5,
            random_state=random_state,
        ),
        "random_forest_office": RandomForestClassifier(
            n_estimators=120,
            class_weight="balanced",
            random_state=random_state,
            n_jobs=-1,
        ),
    }


def build_time_candidates(random_state: int = 42) -> dict[str, Any]:
    from sklearn.dummy import DummyRegressor
    from sklearn.ensemble import HistGradientBoostingRegressor
    from sklearn.linear_model import Ridge

    return {
        "median_baseline": DummyRegressor(strategy="median"),
        "ridge_regression": Ridge(alpha=1.0),
        "hist_gradient_boosting": HistGradientBoostingRegressor(
            max_depth=4,
            max_iter=150,
            learning_rate=0.08,
            random_state=random_state,
        ),
    }


def build_breach_candidates(random_state: int = 42) -> dict[str, Any]:
    from sklearn.dummy import DummyClassifier
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.linear_model import LogisticRegression

    return {
        "majority_baseline": DummyClassifier(strategy="most_frequent"),
        "logistic_breach": LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            random_state=random_state,
        ),
        "random_forest_breach": RandomForestClassifier(
            n_estimators=140,
            max_depth=6,
            class_weight="balanced",
            random_state=random_state,
            n_jobs=-1,
        ),
    }
