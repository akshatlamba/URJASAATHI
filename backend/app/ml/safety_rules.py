from __future__ import annotations

import re
from dataclasses import dataclass


@dataclass(frozen=True)
class SafetyRuleMatch:
    code: str
    description: str
    matched_terms: list[str]


_RULES: list[tuple[str, str, list[str]]] = [
    (
        "SOP-01",
        "spark + pole/electrical asset",
        ["spark", "sparking", "arcing", "arc fault", "sparks"],
    ),
    (
        "SOP-02",
        "hanging wire + live conductor",
        ["hanging wire", "low wire", "fallen wire", "snapped wire", "live wire", "overhead service wire hanging", "wire hanging"],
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

_PUBLIC_PLACE_TERMS = ["school", "hospital", "bus stop", "bus shelter", "market", "park", "kids", "children"]


def evaluate_safety_rules(text: str, category_hint: str | None = None) -> SafetyRuleMatch | None:
    """
    Explicit written safety rules.
    Rule principle: Safety never waits for model confidence.
    """
    lower = text.lower()

    for code, desc, terms in _RULES:
        matched = [t for t in terms if re.search(rf"\b{re.escape(t)}\b", lower)]
        if matched:
            context_terms = [p for p in _PUBLIC_PLACE_TERMS if p in lower]
            all_terms = matched + context_terms[:2]
            detail = f"{code}: {' + '.join(all_terms)}"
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
