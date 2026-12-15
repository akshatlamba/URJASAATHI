# URJASAATHI

**Your Intelligent Electricity Grievance Companion** — *Team Code Storm*

> **Project Status:** Planning / Pre-build (repository initialized). All architecture, workflows, metrics, and UI concepts documented below reflect the proposed design in the Team Code Storm project guide and are illustrative until implemented, tested, and benchmarked.

---

## Overview

Electricity distribution utilities receive complaints across outages, billing disputes, meter issues, and electrical hazards. **URJASAATHI** is a proposed human-in-the-loop grievance triage and resolution-tracking system designed to help operators classify complaints faster, route them to the right resolving office, spot SLA deadline risks early, and escalate safety hazards immediately.

The assisted workflow does **not** replace human operators—it prepares structured predictions, explanations, and confidence scores so operators can confirm, correct, or escalate cases consistently.

### Problems Addressed (Assumptions to Validate)
- **Unclear category:** Determining what a complaint is actually about from raw consumer input.
- **Wrong desk:** Reducing costly inter-office transfers caused by misrouting.
- **Hidden urgency:** Preventing safety hazards (e.g., *"Wire hanging low"*, *"Pole near the school is sparking"*) from sitting in ordinary queues.
- **Late warning:** Detecting likely Service Level Agreement (SLA) deadline misses before deadlines pass.

---

## Proposed Capabilities

### MVP Scope (`★`)
1. **Classification (`★`)** — Suggest the complaint category.
2. **Office Routing (`★`)** — Recommend the resolving office/field unit.
3. **Resolution Time (`★`)** — Estimate expected resolution duration (in hours).
4. **SLA Risk (`★`)** — Flag likely SLA deadline misses (initially by comparing predicted resolution time against remaining SLA time; a dedicated classifier can be evaluated later).
5. **Human Review (`★`)** — Confidence-aware review panel allowing operators to **Accept**, **Correct**, or **Escalate** recommendations.

### Extended Capabilities
6. **Safety Priority** — Explicit written safety rules that trigger immediate urgent escalation regardless of model confidence (*"Safety never waits for confidence"*).
7. **Duplicate Detection** — Identify duplicate complaints (only if permitted data supports it).
8. **Explainability** — Surface SHAP-style feature contributions (e.g., influential words/fields) alongside predictions so recommendations always carry a reason.

---

## End-to-End Processing & Operator Workflow

```text
Consumer files complaint
        │
        ▼
Input validation & preprocessing (filing-time features only)
        │
        ▼
ML service: Category + Resolving Office + Resolution Time
        │
        ▼
SLA risk & written Safety Priority rules
        │
        ▼
Explanation (SHAP) + Calibrated Confidence
        │
        ▼
Operator Dashboard & Review Flow
  ├── Safety rule triggered? ──(Yes)──► Urgent: immediate human attention
  └── (No) ──► Confidence above tested threshold?
                 ├── (Yes) ──► Operator confirms / corrects / escalates
                 └── (No)  ──► Full manual review
```

- **Queue Ordering:** Safety alerts first, then SLA deadline risk, then complaint age.
- **Analytics:** Interactive views across category mix, backlog status (`Open`, `In progress`, `Resolved`), and priority load (`Urgent`, `High`, `Normal`).

---

## Planned Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Interface** | Next.js, React, TypeScript, Tailwind CSS | Consumer pages, operator dashboard, type safety, styling |
| **API** | Python, FastAPI | Business logic, endpoints, integration |
| **Data** | PostgreSQL, Pandas, NumPy | Storage, validation, cleaning, numeric processing |
| **ML** | Scikit-learn, CatBoost / LightGBM | Baselines and boosted-tree models |
| **Explainability** | SHAP | Feature contribution explanations |
| **Charts** | Plotly | Interactive analytics visualizations |
| **Testing** | Pytest, Playwright | Backend/API tests and browser end-to-end tests |

---

## Architecture & Integration Approach

```text
┌───────────────────────────┐      HTTPS / JSON      ┌───────────────────────────┐
│   Frontend (Akshat)       │ ◄────────────────────► │   Backend (Piyush)        │
│   Next.js UI & Dashboard  │                        │   FastAPI & Integration   │
└─────────────▲─────────────┘                        └──────▲─────────────▲──────┘
              │ screen designs                              │             │ features / output
┌─────────────┴─────────────┐                        ┌──────┴──────┐ ┌────┴────────────────┐
│ Product Experience        │                        │ Database    │ │ ML Service          │
│ (Ashutosh)                │                        │ (Anugrah)   │ │ (Divyansh)          │
│ Workflows & safety rules  │                        │ PostgreSQL  │ │ Classify/route/time │
└───────────────────────────┘                        └─────────────┘ └─────────────────────┘
```

**Integration principle:** *Contracts first, parallel work second.*
1. Agree upfront on data fields, API request/response contracts, and confidence/priority rules.
2. Serve hypothetical sample responses from the FastAPI backend so frontend development can proceed before trained models are wired in.

---

## ML Methodology, Evaluation & Safeguards

### Modeling & Validation Rules
- **No Data Leakage:** Use **time-aware splits** (train on older complaints, validate/test on newer ones where suitable) and **only filing-time features** (never post-filing fields such as `closed by`).
- **Baseline First:** Train and benchmark a simple baseline before moving to CatBoost or LightGBM.
- **Class Imbalance & Calibration:** Use class weights/per-class evaluation for rare categories, and calibrate probabilities on validation data before choosing review thresholds.
- **Metrics Tracked:**
  - Classification & Routing: Accuracy, Macro F1, Per-class Precision/Recall, Confusion Matrix
  - Safety & Rare SLA Breaches: Recall, Precision, Precision-Recall curve
  - Resolution Time: Mean Absolute Error (MAE in hours)
  - Human Review: Override rate, review time, missed urgent cases

### Responsible AI, Security & Audit Safeguards
- **Hazard escalation:** Written safety rules override low model confidence; operators can escalate any complaint.
- **Accountability:** Log predictions, model version, reviewer identity, corrections, and final decisions.
- **Privacy & Confidentiality:** Keep permitted data local—never send complaint data to external AI tools; enforce role-based access.
- **Security:** Authentication, encryption, input validation, and no secrets committed in code.
- **Honest Reporting:** Label all data and outputs clearly as **real** or **illustrative**; do not claim safeguards or metrics without verification.

---

## Team Structure & Responsibilities

| Member | Role | Core Deliverables |
| --- | --- | --- |
| **Piyush Kumar** | Team Lead, Backend & AI/ML Architect | Architecture, FastAPI backend, API contract, overall integration |
| **Akshat** | Frontend & Application Engineer | Next.js consumer interface and operator dashboard |
| **Anugrah** | Data Engineering & Database Engineer | PostgreSQL schema, data validation, preprocessing pipeline |
| **Divyansh** | ML Engineering & Model Evaluation | Baseline & boosted models, calibration, evaluation report |
| **Ashutosh** | Product Experience & Workflow Engineer | Wireframes, operator review flows, safety rules |

---

## Roadmap & Pre-Build Checklist

### Phases
1. **Requirements** *(All, led by Piyush)* — Agreed scope
2. **Data validation** *(Anugrah)* — Clean local data pipeline
3. **Baseline ML** *(Divyansh)* — Reference benchmark scores
4. **Improvement** *(Divyansh, Piyush)* — Tuned & calibrated model
5. **Backend + database** *(Piyush, Anugrah)* — Working FastAPI & PostgreSQL schema
6. **Frontend** *(Akshat, Ashutosh)* — Usable consumer & operator screens
7. **Integration** *(Piyush)* — End-to-end flow
8. **Testing** *(All)* — Pytest & Playwright test report
9. **Prototype** *(All)* — Working demo

### Before We Build
- [ ] Confirm hackathon rules and permitted local data use *(Piyush)*
- [ ] Agree on data fields and database schema *(Anugrah)*
- [ ] Agree on evaluation metrics and baseline *(Divyansh)*
- [ ] Sketch operator, safety, and human-review flows *(Ashutosh)*
- [ ] Set up the Next.js frontend project *(Akshat)*
- [ ] Freeze the FastAPI request/response contract *(Piyush)*

---

**Definition of Done:** Tested, documented, integrated, and clearly labelled as real or illustrative.
