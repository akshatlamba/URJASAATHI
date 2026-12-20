# URJASATHI Safety Priority & Human Review SOP

> **Core Principle:** *Safety never waits for model confidence.*

## Written Safety Rules (`backend/app/ml/safety_rules.py`)

Any incoming complaint matching one of the rules below is immediately marked `safety_flag = true`, `category = SAFETY`, `priority = URGENT`, and `sla_risk = HIGH`, regardless of the ML model's confidence score:

| Rule Code | Trigger Condition | Example Keywords | Mandatory Action |
| --- | --- | --- | --- |
| **SOP-01** | Sparking or arc fault on pole / electrical asset | `spark`, `sparking`, `arcing`, `arc fault` | Pin to top of queue; alert operator immediately |
| **SOP-02** | Low, hanging, fallen, or snapped live conductor | `hanging wire`, `low wire`, `fallen wire`, `snapped wire`, `live wire` | Pin to top; SLA target tightened near transit/public places |
| **SOP-03** | Transformer fire, smoke, burning smell, or blast | `fire`, `smoke`, `burning`, `blast`, `explosion` | Immediate urgent dispatch & supervisor escalation |
| **SOP-04** | Electric shock or leakage current hazard | `shock`, `electrocution`, `current in pole`, `current leaking` | Immediate urgent dispatch & public safety warning (`112`) |

## Human-in-the-Loop Decision Flow
1. **Safety Rule Triggered?** → Urgent immediate human attention (opaque red `SafetyBanner`, bypasses confidence gate).
2. **Confidence Below Threshold (default `0.75`)?** → Flagged `Needs review` for full operator verification.
3. **Confidence At/Above Threshold?** → Operator still confirms (`Accept [A]`), edits (`Correct [C]`), or escalates (`Escalate [E]` with inline confirmation step).
4. **False Alarm Dismissal:** Requires a non-empty written reason (minimum 3 characters) and writes a permanent audit log entry.
