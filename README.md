# Samajhai — Don't Just Learn. Understand.

**Product Description:** *Your Personal AI Learning Coach.*  
**Hackathon Theme:** `03 — Education & Future of Learning` (GDG on Campus COMSATS Lahore — Problem to Product)  
**Live App:** [https://samjh-ai-one.vercel.app/](https://samjh-ai-one.vercel.app/)  
**Architecture:** Full-Stack Adaptive Learning Platform (`frontend/` React + TypeScript + Vite + Tailwind CSS + Framer Motion + Recharts; `backend/` FastAPI + SQLAlchemy + Alembic + PyMuPDF + Google Gemini SDK; `database` Neon PostgreSQL).

---

## Product Overview, Problem & Honest Observation

Across university cohorts (including CS, engineering, and quantitative courses), three recurring failure modes appear right before midterms and finals:

1. **Illusion of Competence:** Students re-read familiar lecture slides or highlight PDFs for hours, feeling productive while an undetected prerequisite gap two chapters earlier silently breaks later problem-solving.
2. **Passive AI Chatbots:** Existing tools (ChatGPT, generic PDF summarizers) hand out fluent answers without checking whether the student actually understands the concept, nor do they track topic-level accuracy across attempts.
3. **Bilingual Intuition Friction:** Many students study dense technical terminology in English while forming their deepest conceptual mental models in Urdu—yet existing study platforms treat technical comprehension as English-only.

**Samajhai** replaces passive workarounds with an evidence-based adaptive learning loop:

`UPLOAD → EXTRACT → MAP TOPICS → DIAGNOSE → DETECT GAPS → PERSONALIZE → PRACTICE → RETEST → IMPROVE`

Unlike generic chatbots, Samajhai **never invents student mastery scores**—AI generates structured content, while a separate deterministic engine scores real attempts and enforces a minimum evidence threshold (`>= 2` assessed questions) before labeling mastery.

## Target Audience

- University students preparing for exams, digesting dense technical courses, and isolating weak concepts.
- Bilingual learners who benefit from optional conceptual bridges in **Urdu (`Noto Nastaliq Urdu`)** alongside technical English material.

## Core Features

1. **Course Management**: Create, edit, and delete courses, or load a clearly labeled **Sample Linear Algebra Course** with a multi-page academic PDF.
2. **PDF Document Intelligence (PyMuPDF)**: Validates PDF signatures/size, extracts text page-by-page preserving page references, and handles extraction errors with retry capability.
3. **Hierarchical Topic Mapping**: Structures courses into `Course → Chapter → Topic → Subtopic → Learning Objectives` with source page citations and prerequisite provenance (`document_structure` vs `ai_suggested`).
4. **Diagnostic & Mastery Assessments**: Generates MCQ, conceptual, and application questions across Easy/Medium/Hard difficulty levels; hides correct answers until submission; persists every attempt.
5. **Deterministic Knowledge-Gap Detection Engine**: Calculates topic accuracy, difficulty-adjusted scores, and recent performance server-side—never trusting AI-invented mastery scores. Enforces a minimum evidence threshold (`>= 2` assessed questions) before classifying topics as `Strong (80–100%)`, `Developing (50–79%)`, `Needs Attention (<50%)`, or `Not Enough Data`.
6. **Adaptive Personalized Learning Paths**: Ranks topics by weakness, prerequisite impact, and repeated errors. Never auto-completes activities solely because an explanation was read.
7. **Targeted Practice & Bilingual Coaching**: Grounded explanations, worked examples, page-cited source excerpts, Socratic follow-up Q&A, and optional Urdu conceptual summaries.
8. **Retesting & Progress Analytics**: Compares previous vs. latest attempt scores and topic accuracy deltas over time.
9. **Complete Samajhai Brand Identity**: Scalable SVG logo suite (horizontal, vertical, icon-only, monochrome, dark/light, app icons, favicon), light default + dark mode design tokens, `Manrope` + `Inter` + `Noto Nastaliq Urdu` typography, and Framer Motion transitions respecting `prefers-reduced-motion`. See [docs/BRAND_GUIDELINES.md](docs/BRAND_GUIDELINES.md).

---

## Architecture & Project Structure

```text
samajhAi/
├── frontend/
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── manifest.webmanifest
│   │   └── brand/logos/          # Horizontal, vertical, icon, wordmark, mono, app-icon SVGs
│   ├── src/
│   │   ├── components/
│   │   │   ├── brand/SamajhaiLogo.tsx
│   │   │   └── ui/               # AppShell, MotionPrimitives, ThemeToggle, MasteryBadge
│   │   ├── contexts/             # AuthContext, ThemeContext
│   │   ├── pages/                # LandingPage, AuthPage, BrandSystemPage + 10 app pages
│   │   ├── services/api.ts       # Typed REST client
│   │   ├── styles/tokens.css     # Primitive -> Semantic CSS tokens (light + dark)
│   │   └── types/api.ts
│   └── package.json
├── backend/
│   ├── alembic/                  # Database migrations
│   ├── app/
│   │   ├── api/routes/           # auth, courses, documents, topics, assessments, mastery
│   │   ├── core/                 # config, database, security (bcrypt + JWT + SlowAPI)
│   │   ├── models/entities.py    # 17 relational SQLAlchemy tables
│   │   ├── schemas/schemas.py    # Pydantic request/response contracts
│   │   └── services/
│   │       ├── ai/               # Provider abstraction + 6 separated AI services
│   │       ├── document/         # PyMuPDF extraction & validation
│   │       ├── mastery/          # Deterministic scoring engine
│   │       └── recommendations/  # Adaptive learning path generator
│   └── tests/test_samajhai_api.py
├── docs/BRAND_GUIDELINES.md
├── .env.example
└── vercel.json                   # Single-project Vercel Services (frontend + backend)
```

## Database Design Overview

17 relational tables managed by SQLAlchemy & Alembic (`backend/app/models/entities.py`):
`users`, `courses`, `documents`, `document_pages`, `chapters`, `topics`, `subtopics`, `learning_objectives`, `assessments`, `questions`, `assessment_attempts`, `student_answers`, `topic_mastery`, `learning_paths`, `learning_activities`, `learning_progress`, `ai_generation_logs`.

Supports **PostgreSQL** (`postgresql+psycopg://...`) in production and **SQLite** (`sqlite:///./samajhai_dev.db`) out of the box for local development.

---

## Local Development Setup

### 1. Environment Variables
Copy `.env.example` to `.env` (or `backend/.env`):
```bash
cp .env.example .env
```
Set `SECRET_KEY` and optionally `GEMINI_API_KEY` (from Google AI Studio) and `DATABASE_URL` (PostgreSQL/Supabase).
> **Note on AI Mode:** When `GEMINI_API_KEY` is not provided, Samajhai transparently runs in `deterministic_local` mode using PyMuPDF page text extraction and heuristic NLP topic/question generation, clearly reported in `/health` and Settings without fabricating Gemini responses.

### 2. Backend Setup
```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Demo Instructions (Live & Local)

1. Open [https://samjh-ai-one.vercel.app/](https://samjh-ai-one.vercel.app/) (or `http://localhost:5173` locally) and click **Try Interactive Demo** (or go to `/auth` and click **Enter Labeled Demo Student Account**).
2. **Test Login Credentials** (if signing in manually):
   - **Email:** `demo@samajhai.edu`
   - **Password:** `SamajhaiDemo2026!`
3. The demo account provisions a clearly labeled **Sample Course (`MATH-204`)** with a real generated 3-page PDF, extracted topics, an initial diagnostic attempt (`50%`), identified knowledge gaps (`Eigenvalues & Characteristic Equations`), and an adaptive roadmap.
4. You can also register your own account, create a custom course, and upload any real unencrypted `.pdf` document to test the full pipeline end-to-end.

---

## Testing

### Backend (Pytest)
```bash
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend (Vitest + Production Build)
```bash
cd frontend
npm test
npm run build
```

---

## Deployment Configuration (All-on-Vercel)

Samajhai is configured via [`vercel.json`](vercel.json) using **Vercel Services** (in Beta on all plans) to deploy **both** the React/Vite frontend (`frontend/`) and the Python FastAPI backend (`backend/`) in a **single Vercel project**—no Render server required:

1. Import [`https://github.com/riazaslam029/samjh-Ai`](https://github.com/riazaslam029/samjh-Ai) into Vercel with **Root Directory** left at the repo root (`.`), so Vercel reads `vercel.json`.
2. **Environment Variables on Vercel**:
   - **No `VITE_API_BASE_URL` needed**: production builds automatically call `/api`, routed internally by `vercel.json` to the Python `backend` service.
   - **No `GEMINI_API_KEY` needed**: when omitted, the backend runs transparently in `deterministic_local` mode using PyMuPDF + local heuristics.
   - **Recommended for persistent user data**: Attach **Neon Postgres** or **Supabase Postgres** from the Vercel Marketplace (sets `POSTGRES_URL` / `DATABASE_URL`, automatically normalized to `postgresql+psycopg://`) and set `SECRET_KEY` + `APP_ENV=production`. Without a Postgres database, Vercel Functions fall back to ephemeral `/tmp/samajhai_dev.db` SQLite storage across cold starts.
   - **Upload Note**: Vercel Functions enforce a 4.5 MB request payload ceiling (`MAX_UPLOAD_SIZE_MB` adjusts to 4 MB on Vercel).

## Known Limitations & Next Improvements

- **Scanned PDFs without OCR:** PyMuPDF requires selectable embedded text; image-only scanned PDFs return a clear validation message explaining why extraction could not proceed. Adding optional OCR preprocessing (Tesseract / Gemini multimodal PDF pages) is a clean next step.
- **Long-Term Retention Scheduling:** Current mastery scores reflect assessment accuracy and recency; adding SM-2 spaced repetition decay intervals is planned next.
- **PostgreSQL Live Verification:** Live-verified against Neon PostgreSQL on Vercel ([`/health`](https://samjh-ai-one.vercel.app/health) reports `"persistence": "postgres"`) and locally via SQLite + Alembic migrations.
