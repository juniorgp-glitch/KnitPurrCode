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

## ✨ What's inside

| | |
|---|---|
| 🧩 **Block editor** | C and C++ as blocks, following our own design sheet: ○ slots, `[tipo ▾]` dropdowns, ⊕ optional parts, ✎ manual gaps. Real two-way sync with the code view |
| ⚙️ **Compiler and runner** | Our own engine checks programs like a compiler (missing `;`, `#include`, `&` in `scanf`, `%lf`…), runs them with C semantics and grades them against visible and hidden tests |
| 🎯 **36 challenges** | Six courses × six levels (Easy, Normal, Hard, Extreme, Expert, Hacker), with objectives, assessment criteria and progressive hints |
| 🐱 **MichiCode** | A programming tutor inside the editor: explains blocks, errors and concepts, gives hints one at a time, never the solution |
| 👩‍🏫 **Live supervision** | Teachers watch each student's blocks, code, errors and MichiCode conversation in real time (Supabase Realtime + RLS) |
| 🗂️ **Version history** | Every Submit is a saved version (no manual commits). Teachers and students compare versions line by line |
| 🏆 **Recognitions** | Finish every Hacker challenge, or pass every challenge first time, to unlock a special colour for your name |
| 🛡️ **Admin panel** | Incidents reported by students and teachers, with status and internal notes |
| ⭐ **Reviews** | Five-star reviews from signed-in users; demo examples are clearly labelled |
| 🌍 **es · ca · en** | The whole interface, the compiler messages and the exercises in three languages; light, dark and automatic themes |

## 🏗️ Architecture

```mermaid
flowchart LR
    S[👩‍🎓 Student browser<br/>block editor] -->|code, runs, submissions| API
    T[👨‍🏫 Teacher browser<br/>live view] -->|overview, history| API
    API[FastAPI on Vercel<br/>engine: parse · check · run · grade] -->|optional hints| AI[OpenAI API]
    API <-->|users, results, versions| DB[(Supabase Postgres)]
    DB -.->|Realtime + RLS| T
```

- **Frontend:** vanilla JS (ES modules, no build step) in 4 layers (pages → components → services → api).
  The editor (`frontend/js/editor/`) parses and generates C/C++ in the browser for instant sync.
- **Backend:** layered FastAPI app (routes → services → repositories) on Vercel. It validates every input,
  re-parses code itself, enforces permissions and rate limits, and is the only place with secret keys.
- **Engine:** `backend/engine/`, a teaching implementation of C and C++ in pure Python (no compiler binaries).
- **Database & realtime:** Supabase Auth, Postgres with Row Level Security and Realtime.

Read more: [architecture](docs/architecture.md) · [block editor and engine](docs/editor.md) · [database](docs/database.md).

## 📁 Project structure

```
KnitPurrCode/
├── backend/
│   ├── main.py             # entrypoint (API + frontend mounting)
│   ├── core/               # settings, auth (Supabase tokens), errors, rate limits
│   ├── api/routes/         # HTTP layer: accounts, learning, staff (teacher, admin, reviews)
│   ├── services/           # users, coursework, supervision, tutor, feedback
│   ├── repositories/       # data access (Supabase)
│   ├── engine/             # C / C++ lexer, parser, checker, interpreter, grader
│   ├── content/            # the 36 challenges (reference solutions stay on the server)
│   └── schemas/            # validated request bodies
├── frontend/
│   ├── *.html              # landing, auth, dashboard, classroom, solve (editor), admin…
│   ├── css/  assets/
│   └── js/
│       ├── editor/         # block editor: lang/ (parser, codegen), blocks/ (model, render, dnd)
│       ├── pages/ components/ services/ api/   # 4 layers
│       └── i18n/           # es · ca · en
├── supabase/migrations/    # schema, RLS, realtime publication
├── scripts/                # seed_demo.py (demo accounts), check_i18n.mjs
├── tests/                  # engine, content, parser parity (JS ↔ Python), API
└── docs/
```

## 🚀 Getting started

### Prerequisites
- Python 3.13 and [uv](https://docs.astral.sh/uv/) (`pip install uv`), Node.js (only for the i18n and parser-parity checks)
- A [Supabase](https://supabase.com) project
- Optionally an OpenAI API key (MichiCode's free-question answers)

### Run locally
```bash
git clone https://github.com/juniorgp-glitch/KnitPurrCode.git
cd KnitPurrCode

uv sync                       # creates .venv and installs everything from uv.lock
cp .env.example .env          # then fill in your keys
npx supabase db push          # apply the migrations (needs SUPABASE_ACCESS_TOKEN)
uv run python scripts/seed_demo.py   # demo accounts, classrooms and labelled demo reviews
uv run uvicorn backend.main:app --reload
```

- App: http://localhost:8000 · API docs: http://localhost:8000/api/docs

### Tests and linting
```bash
uv run pytest                 # engine, 36 exercises, parser parity, API
uv run ruff check .
node scripts/check_i18n.mjs   # es / ca / en have the same keys and every used key exists
```

### Environment variables

| Variable | Where it's used | Description |
|---|---|---|
| `SUPABASE_URL` | backend + frontend | Your Supabase project URL |
| `SUPABASE_PUBLISHABLE_KEY` | backend + frontend | Public key, protected by RLS (used for sign-in and Realtime) |
| `SUPABASE_SECRET_KEY` | **backend only** | Secret key. Never expose it to the browser |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | **backend only** | Optional: AI answers for MichiCode (in-app feature only) |
| `SUPABASE_ACCESS_TOKEN` | local tooling | Applying migrations. Never set it on Vercel |
| `DEMO_ADMIN_PASSWORD` | local tooling | Written by `seed_demo.py` for the admin account. Never commit it |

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
- [x] Sign-in and registration with Supabase Auth through the backend (validated, role-protected)
- [x] Block editor for C and C++ with real two-way sync with the code
- [x] Own compiler checks, interpreter and grader with hidden tests and requirements
- [x] 36 original challenges in six difficulty levels, assignments and mock exams
- [x] MichiCode tutor in the editor: block / error explanations and progressive hints (rate-limited)
- [x] Real-time supervision and Git-style version history for teachers
- [x] Recognitions (Hacker, First time), admin incident panel and five-star reviews
- [ ] Class-wide error-pattern insights from the stored diagnostics
- [ ] Move the remaining demo catalogue (forum, projects, course content) to the database

### Try the demo

Open the site, click **Iniciar sesión** and pick a demo account (password `Demo1234`):
student `aina.costa@knitpurrcode.com`, teacher `marta.vidal@knitpurrcode.com` (open *Supervisión en directo*
in one window and a challenge as Aina in another). Each browser tab is its own session, so both
can be open in the same browser: every teacher gets a red "En línea" button (top bar and classroom
header) with the students working in the editor right now, and one click shows that student's screen
live (brief tab, editor view, keyboard input, output, knots and MichiCode chat). All people and centres are fictional. Accounts,
submissions and recognitions are stored in Supabase; the class catalogue, forum and projects are demo
content kept in the browser. Another linked pair, teacher `nuria.soler@knitpurrcode.com` and student `pol.roca@knitpurrcode.com`,
has its own classroom (Programación en C · 4º ESO B) with every feature. Three more classes are
shared by several students and teachers: Texto y cadenas en C (Núria), Arrays y estadística en C
(Marta) and Funciones y recursividad en C++ (Jordi), each with six challenges from Easy to Hacker;
every class has content, assignments, a mock exam, a forum and projects. Four programming languages
share the same blocks, colours and tools: C, C++, **Python** (Python desde cero) and **JavaScript**
(JavaScript desde cero). Python and JavaScript are only parsed on the server (Python `ast`, `esprima`)
and run by a small sandboxed dynamic interpreter (`backend/engine/dynamic.py`) with the same limits.

Security: names and texts are moderated (insults, slurs and staff impersonation refused; HTML and
script URLs stripped), MichiCode refuses prompt injection, harmful requests and insults before any
AI call and checks the AI's answers, pages carry a Content-Security-Policy and the API sends
hardening headers. The database is only reached through parameterised queries. The demo technician `tecnico@knitpurrcode.com` (admin role, same demo
password) opens the incidents panel; the main admin account's password is not public.

In the editor, blocks dragged from the palette land loose on the board and join the program only when
tied to it with a yarn thread (drag from the piece's knot to a block). Errors are shown as knots.
**Run a test** (red button on the home page) is a guided first program with MichiCode as the
teacher: a spotlight leaves everything in shadow except the block to drag, the gap to type in or the
button to press; it works without an account and asks to sign in at the end. Achievements (by
difficulty Easy → Hacker, special and fun ones) give MichiCoins (the paw-print coin), the only currency, to buy
cosmetics (name colours/effects, titles, avatar frames) in **Achievements & shop**. The editor has a
step-by-step **debugger**: breakpoints (click a line number or F9), F5 continue, F10 step over, F11
step into, Shift+F11 step out, variables, call stack and output. Students ask MichiCode for help; asking it to solve the exercise shows an angry MichiCode and files an
automatic *integrity* incident. Teachers get a different chatbot that answers questions about their
class from real data (who is stuck, common errors, a student's progress…).

## 👥 Team

Made by students of Industrial Electronics and Automation Engineering at the Universitat Rovira i Virgili (URV):

- **Alba De Vicente Companys**
- **John Jairo Gutierrez Posada**

GitHub: [@juniorgp-glitch](https://github.com/juniorgp-glitch) · [@Lian0307](https://github.com/Lian0307)

---

<div align="center">
Made with 🧶 and 🐱 at <b>HackEPS 2026</b>
</div>
