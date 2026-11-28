<div align="center">

# 🧶🐱 KnitPurrCode

**Learn to think like a programmer by snapping blocks together — with your teacher watching, guiding and adapting in real time.**

[![Live demo](https://img.shields.io/badge/demo-knitpurrcode.vercel.app-000?logo=vercel)](https://knitpurrcode.vercel.app)
![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)
![Built with JetBrains Air](https://img.shields.io/badge/built%20with-JetBrains%20Air-000?logo=jetbrains)

*HackEPS 2026 · JetBrains challenge: **No code / Low code***

</div>

---

## 💡 The idea

Most AI EdTech tools are a 1:1 chatbot between the student and the AI, as if the teacher didn't exist.
**KnitPurrCode puts the teacher back in the loop.**

It is a Moodle-style classroom platform where students learn programming concepts with a **custom visual block editor** (Scratch-like, with our own design). They read, arrange and *fix* code as blocks, never writing code from scratch. Meanwhile, the teacher sees the whole class **live**.

| 👩‍🎓 Student | 👨‍🏫 Teacher |
|---|---|
| Solves exercises by snapping and fixing blocks | Sees every student's workspace update in real time |
| Asks for help and gets a **hint, never the answer** | Sees *where* the class is stuck, not just *who* |
| Progress is saved across sessions | Gets AI-detected error patterns across the group to decide how to reframe the lesson |

### Teach, don't solve
The AI is never allowed to complete the task for anyone:
- **For the student**, it guides with questions and hints toward the fix instead of supplying it.
- **For the teacher**, it gives a *read* on the class ("8 of 20 students confuse *repeat* with *if*"). It never makes the decision for them.

## 🏗️ Architecture

```mermaid
flowchart LR
    S[👩‍🎓 Student browser<br/>block editor] -->|attempts, help requests| API
    T[👨‍🏫 Teacher browser<br/>live dashboard] -->|class insights| API
    API[FastAPI on Vercel] -->|hints · error-pattern analysis| AI[OpenAI API]
    API <-->|users, exercises, attempts| DB[(Supabase Postgres)]
    DB -.->|Realtime: live updates| T
```

- **Frontend:** vanilla JS (ES modules, no build step) in 4 layers (pages → components → services → api), served from Vercel's CDN.
- **Backend:** layered FastAPI app (routes → services → repositories) deployed as a Vercel Function. It is the only place that holds secret keys.
- **Database & realtime:** Supabase (Postgres + Realtime + Auth), with Row Level Security so each student only sees their own work.
- **AI:** OpenAI models called from the backend, for multi-step diagnosis rather than single-shot answers.

## 📁 Project structure

```
KnitPurrCode/
├── backend/                # FastAPI application
│   ├── main.py             #   entrypoint (API + frontend mounting)
│   ├── core/               #   settings and cross-cutting concerns
│   ├── api/routes/         #   HTTP layer (routers only)
│   ├── services/           #   business logic (AI tutoring, class analytics)
│   ├── repositories/       #   data access (Supabase)
│   └── schemas/            #   Pydantic contracts
├── frontend/               # Static web app (served from the CDN)
│   ├── index.html
│   ├── css/  assets/
│   └── js/
│       ├── pages/          #   1. page controllers
│       ├── components/     #   2. reusable UI (block editor…)
│       ├── services/       #   3. business logic & state
│       ├── api/            #   4. data access
│       └── config/ utils/  #   shared support
├── supabase/               # database migrations + demo seed data
├── tests/                  # pytest suite
├── docs/                   # architecture and design notes
├── .github/workflows/      # CI: lint + tests on every push
├── pyproject.toml          # dependencies, tooling, Vercel entrypoint
└── uv.lock                 # pinned versions (same in local, CI and Vercel)
```

See [docs/architecture.md](docs/architecture.md) for the layering rules and design decisions, and
[docs/database.md](docs/database.md) for the data model and security rules.

## 🚀 Getting started

### Prerequisites
- Python 3.13 and [uv](https://docs.astral.sh/uv/) (`pip install uv`)
- A [Supabase](https://supabase.com) project
- An OpenAI API key (for the in-app AI features)

### Run locally
```bash
git clone https://github.com/juniorgp-glitch/KnitPurrCode.git
cd KnitPurrCode

uv sync                   # creates .venv and installs everything from uv.lock
cp .env.example .env      # then fill in your keys
uv run uvicorn backend.main:app --reload
```

- App: http://localhost:8000
- API docs: http://localhost:8000/api/docs
- Health check: http://localhost:8000/api/health

### Tests and linting
```bash
uv run pytest
uv run ruff check .
```

Add a dependency with `uv add <package>` (or `uv add --dev <package>` for tooling).

### Environment variables

| Variable | Where it's used | Description |
|---|---|---|
| `SUPABASE_URL` | backend + frontend | Your Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | backend + frontend | Public key (`sb_publishable_…`), protected by RLS |
| `SUPABASE_SECRET_KEY` | **backend only** | Secret key (`sb_secret_…`). Never expose it to the browser |
| `OPENAI_API_KEY` | **backend only** | Key for the in-app AI features |
| `OPENAI_MODEL` | backend | Model name to use |

> ⚠️ `.env` is git-ignored. Never commit real keys.

### Deploy
The project deploys to **Vercel** with zero config (FastAPI preset). Set the variables above in *Project Settings → Environment Variables*, then:
```bash
vercel deploy --prod
```

## 🤖 How we built it: agentic development with JetBrains Air

We built KnitPurrCode in **PyCharm with JetBrains Air**, running AI coding agents (Claude Agent and Junie) side by side, each on a different part of the project. We reviewed, steered and rejected their changes; we didn't just accept them. Just as our tool keeps the teacher in the loop, we kept ourselves in the loop with our agents.

> The OpenAI key provided by the organizers is used **only** for the in-app AI features, never for coding assistance.

## 🗺️ Roadmap

- [x] Project skeleton, Vercel deployment and Supabase connection
- [x] Database schema with Row Level Security
- [x] Landing page, light/dark theme, guided tutorial and MichiCode FAQ assistant
- [x] Login / registration UI (student & teacher, centre codes) and virtual classrooms (demo data)
- [x] Spanish, Catalan and English across the whole interface
- [x] Warm yarn-themed redesign, transparent MichiCode artwork and an interactive rolling yarn ball
- [x] 16 fictional schools, institutes and academies with centre codes (frontend + Supabase)
- [x] Learning environment from the design spec: dashboard (deadlines, classes, calendar) and classroom
      workspace (projects, summary, content, practice, mock exams, assignments, forum, students)
- [x] Programming tutor panel (UI and conversation flow; AI integration pending)
- [ ] Connect the frontend to the backend (Supabase Auth + API)
- [ ] Custom block editor with exercises
- [ ] AI tutor endpoint: hints that guide without giving the answer
- [ ] Real-time teacher dashboard and class-wide error-pattern detection

### Try the demo

Open the site, click **Iniciar sesión** and pick a demo account (password `Demo1234`):
student `aina.costa@knitpurrcode.com` or teacher `marta.vidal@knitpurrcode.com`.
All people and centres are fictional, and demo data lives only in your browser.

## 👥 Team

| Name | Role |
|---|---|
| [@juniorgp-glitch](https://github.com/juniorgp-glitch) | |
| [@Lian0307](https://github.com/Lian0307) | |

---

<div align="center">
Made with 🧶 and 🐱 at <b>HackEPS 2026</b>
</div>
