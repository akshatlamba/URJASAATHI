from __future__ import annotations

import json
import re
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from typing import Sequence

_SAFETY_CONFIG_PATH = Path(__file__).resolve().parent.parent.parent / "ml" / "config" / "safety_rules.json"

_DEFAULT_RULES: list[tuple[str, str, list[str]]] = [
    (
        "SOP-01",
        "spark + pole/electrical asset",
        ["spark", "sparking", "arcing", "arc fault", "sparks"],
    ),
    (
        "SOP-02",
        "hanging wire + live conductor",
        [
            "hanging wire",
            "low wire",
            "fallen wire",
            "snapped wire",
            "live wire",
            "overhead service wire hanging",
            "wire hanging",
        ],
    ),
    (
        "SOP-03",
        "fire/smoke/explosion hazard",
        ["fire", "smoke", "burning", "burnt", "blast", "explosion", "transformer fire"],
    ),
    (
        "SOP-04",
        "electric shock / electrocution risk",
        ["shock", "electrocution", "current in pole", "current leaking", "shocked"],
    ),
]

_DEFAULT_PUBLIC_PLACE_TERMS = [
    "school",
    "hospital",
    "bus stop",
    "bus shelter",
    "market",
    "park",
    "kids",
    "children",
]


@dataclass(frozen=True)
class SafetyRuleMatch:
    code: str
    description: str
    matched_terms: list[str]


@lru_cache(maxsize=1)
def load_safety_config() -> tuple[list[tuple[str, str, list[str]]], list[str]]:
    if not _SAFETY_CONFIG_PATH.exists():
        return _DEFAULT_RULES, _DEFAULT_PUBLIC_PLACE_TERMS
    try:
        raw = json.loads(_SAFETY_CONFIG_PATH.read_text(encoding="utf-8"))
        rules = [
            (str(r["code"]), str(r["description"]), [str(t).lower() for t in r["terms"]])
            for r in raw.get("rules", [])
            if r.get("code") and r.get("terms")
        ]
        public_terms = [str(p).lower() for p in raw.get("public_place_terms", [])]
        if not rules:
            return _DEFAULT_RULES, _DEFAULT_PUBLIC_PLACE_TERMS
        return rules, public_terms or _DEFAULT_PUBLIC_PLACE_TERMS
    except Exception:
        return _DEFAULT_RULES, _DEFAULT_PUBLIC_PLACE_TERMS


def evaluate_safety_rules(text: str, category_hint: str | None = None) -> SafetyRuleMatch | None:
    """
    Explicit written, configurable safety rules.
    Rule principle: Safety never waits for model confidence.
    Final operational decisions remain under authorised human oversight.
    """
    lower = text.lower()
    rules, public_place_terms = load_safety_config()

    for code, desc, terms in rules:
        matched = [t for t in terms if re.search(rf"\b{re.escape(t)}\b", lower)]
        if matched:
            context_terms = [p for p in public_place_terms if p in lower]
            all_terms = matched + context_terms[:2]
            if context_terms:
                detail = f"{code}: {matched[0]} + public place ({context_terms[0]})"
            else:
                detail = f"{code}: {desc} ({matched[0]})"
            return SafetyRuleMatch(code=code, description=detail, matched_terms=all_terms)

    if category_hint == "SAFETY":
        return SafetyRuleMatch(
            code="SOP-01",
            description="SOP-01: Consumer explicitly flagged electrical safety hazard",
            matched_terms=["safety hazard"],
        )

    return None


def evaluate_safety_rule_metrics(
    y_true_is_safety: Sequence[bool],
    texts: Sequence[str],
) -> dict[str, int | float]:
    """Track true/false positives and negatives for safety rule evaluation."""
    tp = fp = tn = fn = 0
    for is_safety, txt in zip(y_true_is_safety, texts):
        triggered = evaluate_safety_rules(txt) is not None
        if triggered and is_safety:
            tp += 1
        elif triggered and not is_safety:
            fp += 1
        elif not triggered and is_safety:
            fn += 1
        else:
            tn += 1
    precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
    recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
    return {
        "tp": tp,
        "fp": fp,
        "tn": tn,
        "fn": fn,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
    }
