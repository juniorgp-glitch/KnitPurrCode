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
├── index.html
├── css/
├── assets/
└── js/
    ├── main.js        # entrypoint: picks the page from <body data-page>
    ├── pages/         # 1. page controllers: wire a screen together
    ├── components/    # 2. reusable UI (block editor, badges, cards…)
    ├── services/      # 3. business logic and state
    ├── api/           # 4. data access (backend HTTP, Supabase client)
    ├── config/        # shared constants (never secrets)
    └── utils/         # shared helpers
```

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
