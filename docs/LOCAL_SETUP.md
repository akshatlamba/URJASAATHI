# URJASATHI — Local Setup & Reproducible Execution Guide

## Prerequisites
- **Node.js** 18+ (verified on `v24.21.0`)
- **Python** 3.11+ (verified on `3.13.16`)
- Optional: Docker Desktop for PostgreSQL 16 (`backend/docker-compose.yml`)

## 1. Backend Setup (FastAPI + SQLite + Local ML)
```powershell
Set-Location C:\projects\URJASAATHI\backend
python -m pip install -r requirements.txt
# Optional ML stack (for training locally):
python -m pip install scikit-learn pandas numpy joblib scipy
```

Copy environment template if needed (`backend/.env` is gitignored):
```powershell
Copy-Item .env.example .env
# Set a strong AUTH_SECRET_KEY and APP_ENV=development for local use
```

Start FastAPI server:
```powershell
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
Health check: `http://127.0.0.1:8000/health`  
Interactive Swagger docs: `http://127.0.0.1:8000/docs`

On startup, FastAPI automatically creates tables and runs safe additive migrations (`app/migrations.py`) preserving all existing records.

## 2. Frontend Setup (Next.js App Router)
```powershell
Set-Location C:\projects\URJASAATHI
npm install
```

Run in **Mock mode** (default `.env.local` uses `NEXT_PUBLIC_USE_MOCKS=true`):
```powershell
npm run dev -- --port 3000
```

Run connected to **Live FastAPI backend** (without modifying `.env.local`):
```powershell
$env:NEXT_PUBLIC_USE_MOCKS='false'
$env:NEXT_PUBLIC_SHOW_DEMO_ACCOUNTS='true'
$env:NEXT_PUBLIC_API_URL='http://localhost:8000'
npm run dev -- --port 3000
```

## 3. Demo Accounts (Local Prototype Only — Password: `demo123`)
| Role | Email | Landing Page |
| --- | --- | --- |
| Consumer | `consumer@demo.urjasathi.in` (or `4821 7730 15`) | `/home` |
| Operator | `operator@demo.urjasathi.in` | `/dashboard` |
| Technician | `technician@demo.urjasathi.in` | `/technician` |
| Admin | `admin@demo.urjasathi.in` | `/admin/model` |

## 4. Running Automated Checks
```powershell
# Backend unit & Stage 2 integration tests (18 tests)
Set-Location C:\projects\URJASAATHI\backend
python -m unittest discover -s tests -v

# Frontend static checks & production build
Set-Location C:\projects\URJASAATHI
npm run typecheck
npm run lint
npm run build
```

## 5. Local Synthetic vs Authorised Challenge ML Training
See [`docs/ML_PIPELINE.md`](ML_PIPELINE.md) for exact commands. Never commit confidential datasets or `.joblib` artifacts to GitHub.
