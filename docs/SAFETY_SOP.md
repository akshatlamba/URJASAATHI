# URJASATHI Safety Priority & Human Review SOP (Stage 2)

> **Core Principle:** *Safety never waits for model confidence.*  
> Final operational dispatch and hazard clearance decisions remain under authorised human oversight.

## Configurable Written Safety Rules
Source of truth: [`backend/ml/config/safety_rules.json`](../backend/ml/config/safety_rules.json)  
Rule evaluator: [`backend/app/ml/safety_rules.py`](../backend/app/ml/safety_rules.py)

Any incoming complaint matching one of the rules below is immediately marked `safety_flag = true`, `category = SAFETY`, `priority = URGENT`, and `sla_risk = HIGH`, regardless of ML model confidence:

| Rule Code | Trigger Condition | Example Keywords | Mandatory Action |
| --- | --- | --- | --- |
| **SOP-01** | Sparking or arc fault on pole / electrical asset | `spark`, `sparking`, `arcing`, `arc fault` | Pin to top of queue; alert operator immediately |
| **SOP-02** | Low, hanging, fallen, or snapped live conductor | `hanging wire`, `low wire`, `fallen wire`, `snapped wire`, `live wire` | Pin to top; tighten SLA target near transit/public places |
| **SOP-03** | Transformer fire, smoke, burning smell, or blast | `fire`, `smoke`, `burning`, `blast`, `explosion` | Immediate urgent dispatch & supervisor escalation |
| **SOP-04** | Electric shock or leakage current hazard | `shock`, `electrocution`, `current in pole`, `current leaking` | Immediate urgent dispatch & public safety warning (`112`) |

Public-place context amplifiers (`school`, `hospital`, `bus stop`, `bus shelter`, `market`, `park`, `kids`, `children`) are captured explicitly in the triggered rule description.

## Human-in-the-Loop & Field Closure Safeguards
1. **Safety Rule Triggered?** → Opaque red `SafetyBanner`, bypasses confidence gate, `auto_route_eligible = false`.
2. **Confidence Below Threshold (default `0.75`)?** → Flagged `Needs review` for full operator verification.
3. **Field Technician Completion (`POST /api/technician/tasks/{id}/complete`):** Moves complaint to `FIELD_COMPLETED_PENDING_VERIFICATION` **only**. Does **NOT** close the complaint to `RESOLVED` and does **NOT** clear `safety_flag`.
4. **Department Verification (`POST /api/complaints/{id}/verify`):** Authorised `OPERATOR`/`ADMIN` reviews field proof photo/notes and explicitly decides `VERIFIED` (with optional `clear_safety_flag=true`) or `REJECTED_NEEDS_REWORK`.
5. **Consumer Confirmation (`POST /api/complaints/{id}/confirm`):** Separate step confirming closure, or marking `UNRESOLVED`/`UNABLE_TO_CONFIRM`.
6. **False Alarm Dismissal (`POST /api/complaints/{id}/false-alarm`):** Requires a written reason (minimum 3 characters) and writes a permanent audit log entry.
7. **Evaluation Tracking:** `evaluate_safety_rule_metrics(y_true, texts)` records TP, FP, TN, FN, precision, and recall during local evaluation.
