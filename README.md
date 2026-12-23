# ⚡ URJASATHI
### From Complaint Registration to Verified Resolution

**An AI-powered electricity consumer grievance intelligence and resolution platform.**

URJASATHI aims to transform how electricity-related consumer grievances are registered, classified, prioritised, assigned and tracked. It connects consumers, authorised utility officers and field teams through a structured complaint-resolution workflow.

<p align="center">

  **Built by Team Code Storm**

  *Odisha Energy Innovation Hackathon 2027 — Problem Statement 6*

</p>

---

## 🌐 Overview

Electricity consumers often face challenges beyond simply reporting a complaint. Getting it routed to the correct department, tracking its progress, identifying delays and ensuring that the issue has actually been addressed are equally important.

URJASATHI addresses this challenge through an integrated platform combining AI-assisted grievance intelligence with role-based coordination and a structured resolution process.

**Our vision:** Move from complaint registration to transparent, accountable and verifiable grievance resolution.

## 🚨 Problem Statement

Traditional grievance-handling processes can face several challenges:

- Incorrect classification and routing of consumer complaints.
- Delays in assigning complaints to the appropriate department.
- Limited visibility into complaint progress.
- Difficulty identifying complaints at risk of missing resolution deadlines.
- Gaps between field-level completion and final verification.
- Limited coordination between consumers, officers and field teams.

## 💡 Our Solution

URJASATHI provides a unified grievance intelligence platform with three interconnected user experiences.

| User | Purpose |
|---|---|
| Consumer | Register complaints and follow their progress. |
| Admin / Officer | Review complaints, AI recommendations and manage workflows. |
| Field Team | Access assigned complaints and update field-level progress. |

## 🤖 AI-Powered Grievance Intelligence

The platform is designed around four core AI capabilities:

1. **Complaint Classification** — Identifies the relevant category of an electricity grievance.
2. **Department Recommendation** — Recommends the appropriate resolving office.
3. **Resolution-Time Prediction** — Estimates the time required for complaint resolution.
4. **Deadline-Risk Detection** — Identifies complaints that may be at risk of missing their expected deadlines.

AI provides decision support; authorised officers retain responsibility for official decisions.

## 🔄 How URJASATHI Works

```text
Consumer Registers Complaint
             |
             v
     Complaint Assessment
             |
             v
     AI Grievance Intelligence
             |
      +------+------+
      |             |
 Classification  Predictions
      |             |
      +------+------+
             |
             v
     Officer Review & Routing
             |
             v
       Field Assignment
             |
             v
      Field-Level Action
             |
             v
   Evidence & Completion Update
             |
             v
    Department Verification
             |
             v
    Consumer Confirmation
             |
       +-----+------+
       |            |
    Resolved     Reopening
                    |
                    v
              Officer Review
```

The intended workflow maintains a structured history of complaint progress and supports reopening when an issue remains unresolved.

## ✨ Key Features

- **Consumer Grievance Portal:** A structured interface for electricity complaint registration.
- **AI-Assisted Classification:** Intelligent categorisation of incoming grievances.
- **Smart Department Routing:** Recommendations for the appropriate resolving office.
- **Resolution-Time Prediction:** Estimated complaint resolution timelines.
- **Deadline-Risk Identification:** Early identification of potentially delayed complaints.
- **Officer Dashboard:** A centralised view for complaint review and workflow management.
- **Field-Team Dashboard:** A dedicated interface for field assignments and progress updates.
- **Evidence-Based Workflow:** Support for documenting field-level completion.
- **Verification and Accountability:** A structured approach to departmental verification and consumer confirmation.
- **Complaint Reopening:** A mechanism to bring unresolved issues back for review.

## 🏛️ What Makes URJASATHI Different?

Most grievance platforms focus primarily on registering and tracking complaints.

URJASATHI focuses on the broader grievance lifecycle:

| Traditional Approach | URJASATHI Approach |
|---|---|
| Complaint registration | Structured grievance intelligence |
| Manual categorisation | AI-assisted classification |
| Manual department identification | Department recommendations |
| Reactive delay monitoring | Predicted resolution time and deadline risk |
| Separate stakeholder processes | Consumer, officer and field-team coordination |
| Basic closure | Verification-oriented resolution workflow |

**Our core principle:**

> AI predicts. Authorised officers decide. Every resolution follows an auditable process.

## 🛠️ Technology Stack

The project uses a web-based application architecture with AI-assisted backend capabilities.

Update this section to match the exact technologies in the final repository.

| Layer | Technology |
|---|---|
| Frontend | [Add actual frontend framework] |
| Backend | [Add actual backend framework] |
| Database | [Add actual database] |
| AI / ML | [Add actual AI models and libraries] |
| Deployment | [Add actual deployment platforms] |
| Version Control | Git & GitHub |

## 🖥️ Application Preview

Add screenshots of the actual application here.

| Consumer Portal | Officer Dashboard |
|---|---|
| [Add consumer screenshot](screenshots/consumer.png) | [Add officer screenshot](screenshots/officer.png) |

| Field Team Dashboard |
|---|
| [Add field team screenshot](screenshots/field-team.png) |

## 🎬 Project Demonstration

**URJASATHI — Product Demonstration**

[Watch the URJASATHI Demo Video](ADD_GOOGLE_DRIVE_VIDEO_LINK_HERE)

The demonstration covers the consumer experience, administrative workflow, field-team coordination and core platform capabilities.

## 🚀 Getting Started

Follow these instructions to run the project locally after configuring its dependencies.

### Prerequisites

- Git
- Python (if using the Python backend)
- Node.js and npm (if using the JavaScript frontend)
- Database configuration
- Required environment variables

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd YOUR_REPOSITORY_NAME
```

### 2. Backend Setup

Use the following commands if the repository contains a Python backend:

```bash
cd backend

python -m venv .venv
```

Activate the environment:

**Windows PowerShell**
```powershell
.venv\Scripts\Activate.ps1
```

**Linux / macOS**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables and start the backend using the entry point documented in the backend directory.

### 3. Frontend Setup

If the repository contains a Node.js frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL displayed in the terminal.

> Note: Update these instructions to match the actual repository folder structure, scripts and configuration before publishing.

## 🔐 Environment Variables

Never commit API keys, database passwords, authentication secrets or private credentials.

Create a local `.env` file using the variable names required by your application.

Example:

```env
DATABASE_URL=
AI_API_KEY=
```

Add `.env` to `.gitignore`.

## 👥 Team Code Storm

Built by a student team working on technology-driven solutions for real-world challenges.

| Team Member | Role |
|---|---|
| Piyush Kumar | Team Lead |
| Akshat Lamba | Development Team |
| Anugrah Singh Rajput | Development Team |
| Ashutosh Singh | AI / ML |
| Divyansh | Backend Development |

## 🎯 Project Objective

Our objective is to explore how AI-assisted intelligence and structured digital workflows can improve electricity grievance management, support timely intervention and strengthen accountability between consumers and utility departments.

URJASATHI is being developed as a hackathon-stage prototype, with further validation and integration needed before production deployment.

## 📌 Project Information

- **Project:** URJASATHI
- **Team:** Code Storm
- **Event:** Odisha Energy Innovation Hackathon 2027
- **Problem Statement:** PS 6 — Consumer Grievance Intelligence
- **Category:** AI / Machine Learning / Digital Governance
- **Project Type:** Student Innovation Prototype

---

<p align="center">

  **URJASATHI**

  *Turning Complaints into Accountable Resolutions.*

  Built with purpose by **Team Code Storm**.

</p>
