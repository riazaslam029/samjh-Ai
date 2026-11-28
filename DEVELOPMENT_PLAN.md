# Samajhai — Development Plan

**Brand Identity:** Samajhai (`samajhai.`) — *"Don't Just Learn. Understand."* | *Your Personal AI Learning Coach.*  
**Architecture:** Modular Monolith (`frontend/` React + TypeScript + Vite + Tailwind + Framer Motion + Recharts; `backend/` FastAPI + SQLAlchemy + Alembic + PyMuPDF + Google Gemini SDK).

## Milestones

- **Phase 1: Repository & Environment** — Monorepo layout (`frontend/`, `backend/`, `docs/`), Python 3.13 venv, Node dependencies, `.env.example`, `.gitignore`, Git initialization.
- **Phase 2: Database & Authentication** — Relational schema (17 tables), SQLAlchemy models, Alembic migrations, JWT + bcrypt authentication, ownership & rate-limiting guards.
- **Phase 3: Document Intelligence & AI Services** — PyMuPDF page-preserving extraction, provider-abstracted Gemini SDK layer with honest deterministic local fallback when `GEMINI_API_KEY` is unset, structured topic/chapter/subtopic/objective extraction.
- **Phase 4: Assessment & Deterministic Gap Engine** — Multi-type diagnostic & mastery quizzes, server-side evaluation (never trusting AI-generated mastery scores), evidence-threshold mastery classification (`Strong`, `Developing`, `Needs Attention`, `Not Assessed`), adaptive learning path & targeted practice + retest comparison.
- **Phase 5: Samajhai Brand System** — Scalable SVG logo suite (horizontal, vertical, icon-only, mono, app icons, favicon), design tokens (`#111827`, `#6857F5`, `#927BFF`, `#27C6B4`, `#F7F8FC`, `#E7E9F2`, `#64748B`), light/dark theme, typography (`Manrope`, `Inter`, `Noto Nastaliq Urdu`), `docs/BRAND_GUIDELINES.md`.
- **Phase 6: Frontend Pages & Motion** — Landing page, Auth, Dashboard, Courses, Document Uploads, Topic Maps, Diagnostic Assessments, Knowledge Mastery, Learning Paths, Targeted Practice, Progress Analytics, Settings.
- **Phase 7: Testing, Polish & Verification** — Backend Pytest suite, Frontend Vitest + build check, live full-stack Playwright E2E journey & visual inspection across desktop and mobile.
