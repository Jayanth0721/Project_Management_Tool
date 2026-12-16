# Bloomcraft — Running Changelog

Legend:

- ✅ Done
- 🟡 In progress
- ⬜ Not started
- ⏳ Deferred

---

## Phase 1 — Skeleton ✅

- Monorepo layout with backend + frontend + infra ✅
- docker compose: postgres, redis, backend (uvicorn), frontend (vite) ✅
- Makefile: up/down/migrate/test-backend/test-frontend/lint ✅
- `.env.example` with all variables, `.gitignore`, `.editorconfig` ✅
- Backend Dockerfile (multi-stage, python:3.12-slim, uvicorn) ✅
- Frontend Dockerfile (dev stage with vite) ✅
- Backend health: `GET /health` returns `{"status":"ok"}` ✅
- Frontend: Vite boots, renders placeholder ✅

---

## Phase 2 — Auth + Workspaces ✅

- User model (id, email, full_name, hashed_password, is_active, created_at) ✅
- Workspace model (id, name, slug, plan, created_at) ✅
- WorkspaceMember model (workspace_id, user_id, role: owner/admin/member) ✅
- Invitation model (workspace_id, email, role, token, expires_at, accepted/rejected) ✅
- Auth endpoints: POST register, POST login (returns access+refresh tokens), POST refresh, POST logout, GET /me ✅
- Workspaces CRUD: GET/POST/PATCH/DELETE /api/v1/workspaces ✅
- Workspace members: GET/POST/PATCH/DELETE /api/v1/workspaces/{id}/members ✅
- Invitations: POST /api/v1/workspaces/{id}/invitations, GET /api/v1/invitations/{token}, POST accept ✅
- Alembic initial migration — manual (no auto-generate; hand-written for Phase 2 tables) ✅
- Backend tests: auth flow, create workspace, add member, invite+accept ✅
- Frontend: TanStack Router file-based routes ✅
- Frontend: Zustand authStore with token in memory, refresh interceptor ✅
- Frontend lib/api.ts with axios, automatic Bearer injection, 401→refresh→retry ✅
- Pages: /login, /register, /forgot-password, /accept-invitation/:token, /onboarding ✅
- App shell: AppLayout with Topbar + Sidebar ✅
- Dashboard placeholder page with user greeting ✅
- Profile page: GET /me, update name ✅
- Workspace settings: members table, invite modal (hits live API) ✅
- Tailwind v4 + shadcn/ui Button/Input/Card/Modal/Spinner ✅
- TypeScript strict, eslint ✅

---

## Phase 3 — Bloomcraft Docs (Spaces & Pages) ✅

- Space model (id, workspace_id, key, name, description, icon, is_archived, created_at) ✅
- Page model (id, space_id, parent_page_id, title, slug, body, version, author_id, position, status, created_at, updated_at) ✅
- PageVersion model (page_id, version, body, author_id, message, created_at) ✅
- PageTemplate model (id, workspace_id, name, description, icon, category, body, is_builtin) ✅
- Space CRUD endpoints (GET/POST/PATCH/DELETE) ✅
- Page tree endpoint — returns full hierarchy ✅
- Page CRUD (create, read with versions, update, delete) ✅
- Page version history endpoint ✅
- **Page version restore** — `POST /spaces/{id}/pages/{id}/versions/{n}/restore` ✅
- **Page templates** — 6 built-in templates (Meeting Notes, PRD, Sprint Retrospective, Decision Log, Technical Design Doc, Blank) auto-seeded on startup ✅
- Custom templates — per-workspace create/delete ✅
- **@Mention notifications** — `data-mention-id` attrs parsed on every PATCH, creates Notification rows ✅
- Rich text editor: TipTap with StarterKit + Placeholder extension ✅
- Editor toolbar: Bold, Italic, Strike, Inline Code, H1–H3, Bullet/Numbered lists, Blockquote, Code Block, HR ✅
- Page view mode vs edit mode toggle ✅
- **Collapsible page tree sidebar** with folder icons, search, recent pages, stats ✅
- Template picker modal grouped by category ✅
- Parent page selector on create ✅
- Ancestry breadcrumb in PageDetailPage (walks parent_page_id chain) ✅
- Tabbed Comments + Attachments panel on page detail ✅
- Comments: threaded page-level discussion ✅
- Attachments: upload, download, list on any issue or page ✅

---

## Phase 4 — Bloomcraft (Projects, Issues, Boards, Sprints) ✅

### Projects & Issues

- Project model (id, workspace_id, key, name, avatar_color, lead_id, created_at) ✅
- Issue model (id, project_id, key, type, status_id, priority, summary, description, reporter_id, assignee_id, due_date, story_points, sprint_id, parent_issue_id, position) ✅
- WorkflowStatus model per project (id, project_id, name, color, position, category) ✅
- IssueLabel model + issue-label join ✅
- Projects CRUD (GET/POST/PATCH/DELETE) ✅
- Issues CRUD with auto-numbered keys (PROJ-1, PROJ-2…) ✅
- Issue status transitions ✅
- Issue priority, labels, assignee, story points, due dates ✅
- **Issue Hierarchy**: Epic → Story → Task → Sub-task (parent_issue_id) ✅
- **Issue Linking**: Blocks / Is Blocked By / Relates To / Duplicates relationships ✅
- **Custom Fields per project**: Text, Number, Date, Select, Multi-select, User, URL ✅
- Custom field values stored per issue ✅

### Boards & Sprints

- Board model (id, project_id, name, board_type, wip_limits_json) ✅
- BoardColumn model (id, board_id, status_id, position) ✅
- Sprint model (id, project_id, name, goal, status, start_date, end_date) ✅
- **Kanban Board** with drag-and-drop (columns, WIP limits with visual blocking) ✅
- **Swimlanes** — group board by Assignee, Epic, or Priority ✅
- **Inline sprint goal editing** on the board ✅
- **WIP limit enforcement** — columns visually blocked at capacity ✅
- Sprint lifecycle: create → start → complete ✅
- Sprint goal: `PATCH /sprints/{id}/goal` ✅
- Backlog view: prioritised flat list with drag-to-reorder ✅
- **Bulk edit** — priority, assignee, status across multiple issues (max 100) ✅

### Roadmap & Gantt

- **Epics Roadmap** — Sprint-grouped epic timeline with child-issue progress bars ✅
- `GET /{project_key}/epics-roadmap` endpoint ✅
- **Gantt Chart** — date-bar chart of issues grouped by sprint, overdue in red ✅

---

## Phase 5 — Search, Activity, Notifications ✅

- Full-text search across issues (summary + description) and pages (title + body) ✅
- Search endpoint: `GET /api/v1/search?q=&type=` ✅
- Activity model (actor_id, verb, target_type, target_id, summary, created_at) ✅
- Activity logging on create/update issue, project actions ✅
- Activity feed endpoint per workspace ✅
- Notification model (user_id, kind, payload_json, read_at, created_at) ✅
- Notifications CRUD + bulk mark-read ✅
- Notification badge in sidebar with unread count ✅
- Notification preferences (per-event in-app / email toggles) ✅

---

## Phase 6 — Dashboard, Polish & Deploy ✅

- Dashboard: workspace project stats, issue distribution pie chart, sprint velocity bar chart, recent activity feed, quick links ✅
- Security settings: change password, generate/revoke API tokens, active session list ✅
- Appearance settings: Light/Dark theme, date format, language, default project view ✅
- Plugins page: marketplace-style directory (plugin listing) ✅
- API Docs page: live Swagger embed ✅
- **Cinematic landing page**: snow mountain hero, Alpine Meadows cinematic interlude, bento feature grid, stats strip, footer ✅
- Docker Compose with postgres + redis + backend + frontend + nginx ✅

---

## Extras — Beyond Original Roadmap ✅

### Automation Engine

- AutomationRule model (trigger, trigger_config, action, action_config, is_enabled) ✅
- AutomationExecution audit log model ✅
- **3 triggers**: Issue Created / All Sub-tasks Completed / Due Date Approaching ✅
- **4 actions**: Auto-assign / Close Parent / Notify Assignee / Transition Status ✅
- Triggers hooked into issue create, PATCH, and transition endpoints ✅
- Background `asyncio` task scans due dates every 6 hours ✅
- Full CRUD API for rules per project ✅
- Execution history endpoint (audit log per rule) ✅
- **Automation Rules UI**: rule cards with trigger/action details, toggle enable/disable, delete, expandable run history with status icons ✅
- Create Rule modal with dynamic per-trigger/action config forms ✅

### Issue Management Extras

- Issue hierarchy (Epic → Story → Task → Sub-task) with parent selector ✅
- Issue linking (Blocks, Is Blocked By, Relates To, Duplicates) ✅
- Custom fields per project (6 types) with values stored per issue ✅

### Content & Rich Text (Bloomcraft Editor)

- **`RichEditor` component** — replaces the thin placeholder editor across all pages ✅
- **Slash command palette** — `/` triggers a searchable menu of 15 commands (keyboard-navigable: ↑↓ Enter Esc) ✅
- Commands: H1, H2, H3, Bullet List, Numbered List, Blockquote, Code Block, Table, Divider, Status×5, Embed URL ✅
- **Table support** — `@tiptap/extension-table` 3.27.3; insert 3×3, context toolbar to add/delete rows & cols, toggle header ✅
- **StatusBadge inline node** — colored chips: `TODO · IN PROGRESS · DONE · BLOCKED · REVIEW` ✅
- **Embed URL node** — paste any URL → renders as a link-preview card block ✅
- **Page export** — "Copy as Markdown" (HTML→MD + clipboard), "Export to PDF" (print dialog in new window) ✅
- `@tiptap/extension-link` + `@tiptap/extension-placeholder` installed at matching 3.27.3 ✅

### Cross-linking Projects ↔ Docs

- **`ProjectSpace` model** — join table with unique constraint (project_id, space_id) ✅
- **`IssuePageRef` model** — issue→page references with `relationship_type` (Reference/Spec/Design/Retro/Decision/Test) ✅
- **API** — 8 endpoints: list/link/unlink project↔space (both directions), list/add/remove issue→page refs, page→issues traceability ✅
- **`LinkedSpacesTab`** — "📚 Spaces" tab in ProjectDetailPage; modal to link spaces, open ↗ / unlink actions per card ✅
- **`IssuePageRefs`** — panel on issue detail; space→page picker + relationship type selector, colored ref badges ✅
- **`PageIssueRefs`** — "Traceability" tab on PageDetailPage; shows all issues referencing the page with issue key + project ✅

---

## Known Issues & Deferred

- Alembic migrations: newer models (boards, automation, page_templates, issue_management) use `create_all` on startup — proper migration files not yet written
- `make seed` works in Docker but not on bare Windows (needs `sh` → `pwsh` path)
- Frontend test coverage: only smoke-level (auth + workspace)
- Backend test coverage: ~30% (auth + workspaces only)
- SMTP integration not yet wired — invitations and @mention emails are stub
- Redis is in docker-compose but session caching / rate-limiting not yet activated
- Password reset flow (forgot-password page is a stub)

---

## Decisions Log

| Date       | Decision |
|------------|----------|
| 2026-07-02 | Monorepo (backend + frontend in one repo). PostgreSQL, not MySQL. Pydantic v2. |
| 2026-07-02 | TanStack Router + TanStack Query (not React Router + raw axios). |
| 2026-07-02 | Zustand for auth/workspace state — no Redux. |
| 2026-07-02 | Tailwind v4 + shadcn/ui (not Bootstrap). |
| 2026-07-02 | Hand-written Alembic initial migration (phase-2 tables). Auto-generate after Phase 3. |
| 2026-07-10 | Automation engine uses central `automation_service.py` called by API handlers (not a separate worker process). |
| 2026-07-15 | Bulk edit limited to 100 issues max to prevent lock contention. |
| 2026-08-01 | Landing page uses cinematic photography aesthetic — no UI mockups on hero, snow mountain + Alpine meadows scenes. |
| 2026-08-10 | TipTap mention extension skipped (version conflict 3.27.3 vs 3.30.1) — @mention parsed server-side via `data-mention-id` HTML attributes instead. |
| 2026-08-15 | RichEditor replaces all direct TipTap useEditor calls — single source-of-truth for editor config, extensions, and toolbar. |
| 2026-08-15 | Cross-link relationship types as strings (not enum) to allow future addition without migration. |