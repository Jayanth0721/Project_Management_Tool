# Bloomcraft

An all-in-one workspace for teams — manage projects, track issues, automate workflows, and document knowledge. Everything your team needs, in one place.

> **Status: Feature-complete MVP.** All six planned phases are implemented end-to-end, plus an Automation engine, Issue Hierarchy, Custom Fields, WIP Limits, Swimlanes, Epics Roadmap, Page Templates, and @Mention notifications beyond the original scope.

---

## What's Inside

### 🗂️ Project Management (Bloomcraft-style)
| Feature | Details |
|---|---|
| **Projects & Issues** | Auto-numbered keys (PROJ-1), priority, assignee, story points, due dates, labels |
| **Kanban Board** | Drag-and-drop, WIP limits, swimlanes (by assignee / epic / priority), sprint goal editing |
| **Backlog** | Prioritised list, bulk edit (up to 100 issues), drag-to-reorder |
| **Sprints** | Future → Active → Completed lifecycle, velocity tracking |
| **Epics Roadmap** | Timeline of epics grouped by sprint with child-issue progress bars |
| **Gantt Chart** | Date-bar chart of issues per sprint, overdue issues highlighted |
| **Issue Hierarchy** | Epic → Story → Task → Sub-task with parent selector |
| **Issue Linking** | Blocks / Is Blocked By / Relates To / Duplicates |
| **Custom Fields** | Text, Number, Date, Select, Multi-select, User, URL — per project |

### ⚡ Automation
| Feature | Details |
|---|---|
| **Automation Rules** | No-code rule engine: 3 triggers × 4 actions |
| **Triggers** | Issue Created, All Sub-tasks Completed, Due Date Approaching |
| **Actions** | Auto-assign, Close Parent, Notify Assignee, Transition Status |
| **Scheduler** | Due-date scan runs every 6 hours via asyncio background task |
| **Audit Log** | Every rule execution logged with status + detail |

### 📚 Spaces & Docs (Bloomcraft-style)
| Feature | Details |
|---|---|
| **Wiki Spaces** | Collapsible hierarchy sidebar, search, recent pages, stats hero |
| **Page Templates** | 6 built-in templates (Meeting Notes, PRD, Retrospective, Decision Log, Tech Design, Blank) + custom |
| **Rich Text Editor** | TipTap with formatting toolbar — Bold/Italic/Strike/Code, H1–H3, Lists, Blockquote, Code Block |
| **Page Versioning** | Every save snapshots — full history panel with inline preview |
| **Version Restore** | One-click restore creates a new version with the restored body |
| **@Mentions** | `data-mention-id` attrs parsed on save → in-app notification sent |

### 💬 Collaboration
- Threaded comments on issues and pages
- File attachments (upload, download, inline list)
- In-app notifications with per-event preferences
- Cross-workspace full-text search (issues + pages)

### 📊 Dashboard & Analytics
- Issue distribution pie chart, sprint velocity bar chart
- Recent activity feed, workspace quick stats
- Live unread notification badge in sidebar

### 🔐 Auth & Admin
- JWT (access + refresh token) auth with automatic retry
- Role-based access: Owner / Admin / Member
- Security: change password, generate API tokens, revoke sessions
- Appearance: Light/Dark theme, date format, language, default view
- Workspace: member management, email invitations

---

## Stack

| Layer | Technologies |
|---|---|
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Pydantic v2, Alembic, JWT |
| **Database** | PostgreSQL (production) / SQLite (local dev) |
| **Cache** | Redis (docker-compose; token/session caching planned) |
| **Frontend** | Vite, React 19, TypeScript, TanStack Router, Zustand, Tailwind v4 |
| **Editor** | TipTap (StarterKit + Placeholder) |
| **Charts** | Recharts |
| **Infra** | Docker Compose, Nginx |

---

## Repository Layout

```
nextlab/
├── README.md           — this file
├── UPDATES.md          — full running changelog per phase
├── WORKFLOW.md         — branching, commits, PR, release conventions
├── reachup.md          — production readiness P0/P1/P2 checklist
├── bloomcraft-features.md  — active feature backlog
├── Makefile            — common dev commands
├── docker-compose.yml  — postgres + redis + backend + frontend + nginx
├── .env.example        — all environment variables with placeholders
├── backend/            — FastAPI service
│   ├── app/
│   │   ├── api/v1/     — all REST endpoints
│   │   ├── models/     — SQLAlchemy models
│   │   ├── services/   — business logic layer
│   │   └── main.py     — app entry point + lifespan
│   └── migrations/     — Alembic migrations (Phase 2 tables)
└── frontend/           — Vite + React TS app
    └── src/
        ├── pages/      — route-level components
        ├── components/ — shared UI components
        ├── stores/     — Zustand state (auth, workspace, toast)
        └── lib/        — axios api client
```

---

## Quick Start (Docker)

```bash
cp .env.example .env
make up           # build + start postgres, redis, backend, frontend
```

Then:

- **Frontend**: <http://localhost:5173>
- **Backend**: <http://localhost:8000>
- **API Docs (Swagger)**: <http://localhost:8000/docs>

---

## Local Dev (Without Docker)

```bash
# Backend
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -e ".[dev]"
alembic upgrade head            # apply schema migrations before starting the API
uvicorn app.main:app --reload   # seeds built-in templates on startup

# Frontend
cd frontend
npm install
npm run dev
```

Frontend reads `VITE_API_URL` (defaults to `http://localhost:8000`).

> **Note:** PostgreSQL is the default database. Configure its connection with `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_USER`, `POSTGRES_PASSWORD`, and `POSTGRES_DB` (or set `DATABASE_URL` directly), then run `alembic upgrade head` before starting the backend. SQLite can be selected explicitly with `DATABASE_URL=sqlite+aiosqlite:///./Bloomcraft.db`.

---

## Key API Routes

```
POST   /api/v1/auth/register
POST   /api/v1/auth/login
GET    /api/v1/workspaces/{id}/projects
GET    /api/v1/projects/{key}/issues
POST   /api/v1/projects/{key}/automation/rules
GET    /api/v1/projects/{key}/roadmap
GET    /api/v1/workspaces/{id}/page-templates
POST   /api/v1/spaces/{id}/pages/{id}/versions/{n}/restore
GET    /api/v1/search?q=<query>
GET    /docs                        ← full interactive Swagger UI
```

---

## Documentation

- [**UPDATES.md**](./UPDATES.md) — complete phase-by-phase changelog of what's built
- [**WORKFLOW.md**](./WORKFLOW.md) — team conventions: branching, commits, PR review, releases
- [**reachup.md**](./reachup.md) — production readiness checklist (P0 blockers → P3 nice-to-haves)
- [**bloomcraft-features.md**](./bloomcraft-features.md) — active backlog of remaining features

---

## License

Licensed under the Apache License, Version 2.0. See [LICENSE](./LICENSE).
