# Architecture

## Overview

```mermaid
flowchart LR
    subgraph Browser
      FE[Frontend<br/>vanilla JS, ES modules]
    end
    subgraph Vercel
      CDN[CDN<br/>frontend/]
      API[FastAPI function<br/>backend/]
    end
    FE -->|static files| CDN
    FE -->|/api/*| API
    API -->|secret key| DB[(Supabase<br/>Postgres + Auth)]
    API --> AI[OpenAI API]
    FE -.->|Realtime, publishable key + RLS| DB
```

A single Vercel project serves both parts. FastAPI routes under `/api` always take
priority; everything else is served from `frontend/` through `app.frontend()`, which
Vercel promotes to its CDN at build time.

## Backend: layered

```
backend/
├── main.py           # app creation, router + frontend mounting
├── core/             # settings, security, logging (cross-cutting)
├── api/              # HTTP layer: routers only, no business logic
│   ├── router.py
│   └── routes/
├── services/         # business logic (AI tutoring, class analytics…)
├── repositories/     # data access: the only layer that talks to Supabase
└── schemas/          # Pydantic request/response contracts
```

Dependency rule: `api → services → repositories`. `schemas` and `core` can be used by all.

## Frontend: 4 layers, no build step

```
frontend/
├── index.html, login.html, register.html          # public pages
├── classrooms.html, classroom.html,
│   profile.html, settings.html                    # signed-in pages (guarded)
├── downloads/latest.json                          # desktop installer manifest
├── assets/img/{brand,mascot}/                     # derived from the original artwork
├── css/
│   ├── main.css                                   # imports everything in order
│   ├── base/       tokens (light/dark), reset, layout
│   ├── components/ ui, forms, layout, chatbot, tutorial
│   └── pages/      home, auth, app
└── js/
    ├── main.js        # boots theme + shell (navbar, footer, chatbot, tutorial), picks the page
    ├── pages/         # 1. home, login, register, classrooms, classroom, profile, settings
    ├── components/    # 2. navbar, footer, chatbot, tutorial, modal, toast, form, icons, ui
    ├── services/      # 3. auth, theme, classroom, center, chatbot (FAQ), tutorial, settings…
    ├── api/           # 4. auth, centers, classrooms (+ mock/ demo data until the backend exists)
    ├── config/        # constants (never secrets)
    └── utils/         # dom (safe html templates), storage, validation, text, events
```

### Shells

`<body data-shell>` selects what `main.js` mounts:

| Shell | Pages | Mounted |
|---|---|---|
| `site` | landing, login, register | navbar, footer, FAQ assistant, yarn ball |
| `app` | dashboard, profile, settings | app top bar, FAQ assistant, yarn ball |
| `workspace` | classroom | own sidebar + header, programming tutor, yarn ball limited to the main column |

### Classroom workspace

`pages/classroom/classroom.page.js` builds a three-column CSS grid: **sidebar | section | tutor**
(`components/workspace/`). Both side panels start collapsed (icon rail / vertical tab). Expanding
one widens its grid track, so the content is pushed instead of overlapped; between 900 and 1279 px
only one panel can be open, and below 900 px they become drawers with a backdrop. Each section
(`pages/classroom/sections/*.js`) is an independent module with `render(container, ctx)`; the active
section lives in the URL hash so back/forward navigation works.

### Internationalisation

`js/i18n/` holds `es` (reference), `ca` and `en`. `t(key, params)` supports `{placeholders}` and
`{ one, other }` plurals; static HTML is translated through `data-i18n`, `data-i18n-html` and
`data-i18n-attr`. Demo content stores `{ es, ca, en }` fields resolved with `loc()`. The language
is detected from the browser, saved when changed, and applied with a reload so every part of the
UI (including dates via `Intl`) is rendered consistently. Missing keys log a console warning.

### Shell and cross-cutting behaviour

- **Theme**: `light | dark | system`, stored in `localStorage`. A tiny inline script in each
  page sets `data-theme` before CSS paints (no flash). Colour transitions are enabled after
  the first frame.
- **Navbar / footer / chatbot** are mounted by `main.js` on every page, so they are not
  duplicated in the HTML.
- **Event bus** (`utils/events.js`) decouples components: the navbar, footer, chatbot and
  pages emit `tutorial-start` / `chat-open` without importing each other.
- **Safe rendering**: `html` tagged templates escape every interpolated value unless it is
  explicitly marked `raw()` (icons). No user text is ever injected as HTML.

### Demo mode (until the backend is wired)

`api/*.api.js` expose the contract the real backend will implement (`login`, `register`,
`listCoursesForUser`, `getCourse`…). Today they read and write an in-browser store seeded
from `api/mock/demo-data.js` (fictional centres, teachers and students, mirroring the
Supabase schema). The UI says so wherever it matters. Swapping in the real API only
touches the `api/` layer.

### MichiCode assistant

Floating FAQ assistant (`services/chatbot.service.js`): weighted keyword matching over
normalised text, suggestion chips, actions (open a page, start the tutorial) and mascot
moods (normal, thinking while answering, sad on fallback, angry for warnings). It states
clearly that it is not an AI yet; an LLM endpoint can later implement the same
`answer(question)` contract.

Each layer only imports from layers below it. Pages never call `fetch` directly, and
components never contain business logic. This keeps the block editor reusable between
the student view and the teacher's live view.

**Why no framework or build step?** Zero tooling to set up during a hackathon, instant
deploys and native ES modules in every modern browser. A bundler (Vite) can be added
later without changing the layer structure.

## Security

- `.env` is git-ignored and Vercel-ignored. Real values live in Vercel environment variables.
- The **secret** Supabase key is only used in `backend/repositories/`.
- The browser gets only public configuration from `GET /api/config` (URL + publishable key).
- Row Level Security is enabled on every table. Each table needs explicit policies.
- The organizers' OpenAI key is used only for in-app AI features.

## Real-time teacher view

Students' block-workspace changes are stored in Supabase. The teacher's dashboard
subscribes to Supabase Realtime, so updates arrive without polling and without
long-lived connections on Vercel functions.
