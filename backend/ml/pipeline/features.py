"""
Filing-time feature engineering helpers for all 4 URJASATHI prediction tasks.

Guarantees:
- Only features available at complaint filing time are used.
- Missing values are imputed cleanly using training-only statistics.
- `consumer_account` is intentionally excluded to prevent consumer-ID bias.
"""

from __future__ import annotations

from typing import Any


def build_text_feature_frame(df: Any) -> Any:
    """Return normalized text series safe for TF-IDF vectorization."""
    return df["text"].fillna("").astype(str)


def ensure_structured_columns(df: Any) -> Any:
    """Fill optional structured columns when loading legacy processed CSV splits."""
    out = df.copy()
    if "area" not in out.columns:
        out["area"] = out["feeder"] if "feeder" in out.columns else out["office"]
    if "subtype" not in out.columns:
        out["subtype"] = out["category"].fillna("SUPPLY").astype(str) + "_GENERAL"
    if "feeder" not in out.columns:
        out["feeder"] = out["office"].fillna("UNKNOWN").astype(str)
    if "sla_limit_hours" not in out.columns:
        out["sla_limit_hours"] = out["category"].map(
            {"SAFETY": 4.0, "SUPPLY": 4.0, "METER": 24.0, "BILLING": 24.0}
        ).fillna(4.0)
    if "sla_breached" not in out.columns:
        out["sla_breached"] = (out["actual_hours"].astype(float) > out["sla_limit_hours"].astype(float)).astype(int)
    out["filing_hour"] = out["filing_hour"].fillna(12).astype(int)
    out["filing_weekday"] = out["filing_weekday"].fillna(0).astype(int)
    out["sla_limit_hours"] = out["sla_limit_hours"].fillna(4.0).astype(float)
    out["feeder"] = out["feeder"].fillna("UNKNOWN").astype(str)
    out["area"] = out["area"].fillna("UNKNOWN").astype(str)
    out["category"] = out["category"].fillna("SUPPLY").astype(str)
    out["office"] = out["office"].fillna("UNKNOWN").astype(str)
    out["text"] = out["text"].fillna("").astype(str)
    return out


def make_office_preprocessor():
    """ColumnTransformer combining filing-time text + feeder/area/hour features for office prediction."""
    from sklearn.compose import ColumnTransformer
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.impute import SimpleImputer
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import OneHotEncoder

    return ColumnTransformer(
        transformers=[
            ("text", TfidfVectorizer(ngram_range=(1, 2), max_features=2000, sublinear_tf=True), "text"),
            (
                "cat",
                Pipeline(
                    [
                        ("impute", SimpleImputer(strategy="constant", fill_value="UNKNOWN")),
                        ("ohe", OneHotEncoder(handle_unknown="ignore")),
                    ]
                ),
                ["feeder", "area", "category"],
            ),
            ("num", SimpleImputer(strategy="median"), ["filing_hour", "filing_weekday"]),
        ],
        remainder="drop",
    )


def make_time_preprocessor():
    """ColumnTransformer for resolution-time regression (filing-time features only)."""
    from sklearn.compose import ColumnTransformer
    from sklearn.impute import SimpleImputer
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import OneHotEncoder, StandardScaler

    return ColumnTransformer(
        transformers=[
            (
                "num",
                Pipeline(
                    [
                        ("impute", SimpleImputer(strategy="median")),
                        ("scale", StandardScaler()),
                    ]
                ),
                ["filing_hour", "filing_weekday", "sla_limit_hours"],
            ),
            (
                "cat",
                Pipeline(
                    [
                        ("impute", SimpleImputer(strategy="constant", fill_value="UNKNOWN")),
                        ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                    ]
                ),
                ["category", "feeder"],
            ),
        ],
        remainder="drop",
    )


def make_breach_preprocessor():
    """ColumnTransformer for binary SLA deadline-breach prediction."""
    from sklearn.compose import ColumnTransformer
    from sklearn.impute import SimpleImputer
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import OneHotEncoder, StandardScaler

    return ColumnTransformer(
        transformers=[
            (
                "num",
                Pipeline(
                    [
                        ("impute", SimpleImputer(strategy="median")),
                        ("scale", StandardScaler()),
                    ]
                ),
                ["filing_hour", "filing_weekday", "sla_limit_hours"],
            ),
            (
                "cat",
                Pipeline(
                    [
                        ("impute", SimpleImputer(strategy="constant", fill_value="UNKNOWN")),
                        ("ohe", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
                    ]
                ),
                ["category", "feeder"],
            ),
        ],
        remainder="drop",
    )
