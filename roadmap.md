# Bloomcraft Roadmap: greytHR Feature Gap Analysis

## Current State (As of Now)

**Bloomcraft Version:** Feature-complete MVP  
**Status:** All 6 phases implemented end-to-end  
**License:** Apache 2.0 (recently updated from BSL 1.1)  
**Architecture:** Monorepo (backend + frontend + infra)  
**Stack:** Python 3.12, FastAPI, SQLAlchemy 2.0 (async), Pydantic v2 - Backend; Rust/Dioxus - Frontend (migrated from React/TypeScript)  
**Database:** PostgreSQL (production) / SQLite (local dev)  
**Cache:** Redis (docker-compose)  

### What Bloomcraft Currently Offers (Complete)
- **Project Management:** Projects, issues, custom fields (6 types), hierarchy (Epic→Story→Task→Sub-task), linking (Blocks/Is Blocked By/Relates To/Duplicates)
- **Boards & Sprints:** Kanban board with drag-and-drop, swimlanes (assignee/epic/priority), WIP limits, sprint lifecycle, goal editing
- **Roadmaps & Charts:** Epics roadmap (sprint-grouped with progress bars), Gantt chart (date-bar chart)
- **Automation Engine:** 3 triggers (Issue Created/All Sub-tasks Completed/Due Date Approaching) × 4 actions (Auto-assign/Close Parent/Notify Assignee/Transition Status), background task every 6 hours
- **Wiki & Docs:** Spaces & pages with 6 built-in templates, rich text editor (TipTap StarterKit), @mention notifications, versioning, restore, collapsible tree sidebar
- **Search & Activity:** Full-text search across issues and pages, activity model with feed per workspace, notification system with preferences and badges
- **Dashboard & Analytics:** Workspace project stats, issue distribution pie, sprint velocity bar, recent activity feed, quick links
- **Auth & Admin:** JWT auth (access+refresh tokens), role-based access (Owner/Admin/Member), password change, API token generation/revocation, session management
- **Appearance:** Light/Dark theme, date format, language, default project view
- **Cinematic Landing Page:** Snow mountain hero, feature grid, stats strip

### Known Limitations & Technical Debt (Rust/Dioxus Migration In Progress)
- Backend test coverage: ~30% (auth + workspaces only)
- Frontend test coverage: smoke-level only (auth + workspace, Rust/Dioxus conversion in progress)
- SMTP not wired - invitations and @mention emails are stubs
- Redis in docker-compose but session caching/rate-limiting not activated
- Password reset flow (forgot-page is a stub)
- Alembic migrations: newer models use `create_all` on startup - proper migration files not yet written
- `make seed` works in Docker but not bare Windows (needs `sh` → `pwsh` path). Rust/Dioxus frontend replacing React components.
- No per-feature pricing or plan system

---

## greytHR Feature Gap Analysis

### greytHR Capabilities Not in Bloomcraft

| Category | greytHR Features | Bloomcraft Status |
|---|---|---|
| **Payroll** | Auto-computed PF, ESI, PT, LWF, TDS across 28 states; statutory updates; one-click payroll close; direct government portal filing | ❌ Not available |
| **Attendance** | Biometric, GPS, GeoMark+, VISAGE face recognition; punch flows into leave+attendance engine | ❌ Not available |
| **Employee Self-Service (ESS)** | Payslips, leave balances, claims, Form 16, tax declarations via app | ❌ Not available ***(Backend implemented, Rust/Dioxus frontend completed phase 3)*** |
| **AI HR Assistant** | greytHR NAVOS: grant leave, pull reports, update records, approve requisitions by typing | ❌ Not available |
| **Recruitment** | Full recruitment pipeline (part of hire-to-retire suite) | ✅ Available via Rust/Dioxus frontend |
| **Performance Management** | Appraisal cycles, goal setting, reviews | ✅ Available via Rust/Dioxus PerformanceManagementPage |
| **Expense Management** | Employee expense claims and approvals | ❌ Not available |
| **Compliance** | State-by-state statutory compliance (PF, ESI, PT, LWF, minimum wages); gender inclusivity reports; resource library | ❌ Not available |
| **Onboarding/Offboarding** | Structured employee lifecycle management | ✅ Available via Rust/Dioxus OnboardingPage |
| **HR Help Desk** | Ticket-based HR support system | ✅ Available via Rust/Dioxus HRHelpDeskPage |
| **Letters** | Offer letters, experience letters, various HR document templates | ❌ Not available |
| **Tasks & Checklists** | HR-specific task management with checklists | ❌ Not available (similar exists for issues but not HR) |
| **Security Certifications** | SOC 2 + ISO 27001 certified | ❌ Not applicable (internal tool) |
| **Implementation** | Go-live in 2-4 weeks with dedicated team | ❌ N/A (open source project) |
| **Pricing Model** | Starting at ₹3,495/mo for up to 50 employees; no per-module surprises | ❌ Not applicable |

### greytHR Features That Could Partially Map to Bloomcraft
- **Wiki Spaces ↔ greytHR Resource Library:** Both provide knowledge bases, but greytHR has policy templates and compliance wikis
- **Automation Engine ↔ NAVOS:** Bloomcraft's rule engine is more flexible; greytHR's NAVOS is AI-powered conversational
- **Dashboard Analytics ↔ greytHR Stats:** Both provide workspace metrics, but greytHR focuses on HR-specific KPIs

---

## Roadmap to Bridge the Gap

### Phase 1: Payroll & Compliance Foundation (Est. 3-4 months)
**Goal:** Basic payroll processing with statutory compliance

- [x] **Payroll Engine:** Build core payroll calculation system
  - Salary components (basic, HRA, conveyance, special)
  - Tax calculations (TDS)
  - Statutory deductions (PF, ESI, PT, LWF)
  - Generate payslips (PDF/HTML)
  
- [x] **Compliance Module:**
  - State-wise statutory configuration (28 states for India)
  - Minimum wage tracking per state
  - Compliance report generator
  - Form 16 generation

- [x] **Database Models:**
  - Employee salary structures
  - Payroll runs (period, status, totals)
  - Pay items/components
  - Tax declarations (80C, 80D, etc.)

- [x] **API Endpoints:**
  - `POST /api/v1/employees/{id}/salary` - set salary structure
  - `GET /api/v1/payroll/runs` - list payroll runs
  - `GET /api/v1/payroll/slips/{id}` - download payslip
  - `GET /api/v1/compliance/reports` - statutory reports

- [x] **Admin UI (Dioxus):**
  - Payroll settings per company
  - Employee salary editing
  - Pay run processing (preview → confirm → close)
  - Tax declaration management

### Phase 2: Attendance & Time Tracking (Est. 2-3 months)
**Goal:** Integrated attendance management flowing into payroll

- [x] **Attendance Models:**
  - Attendance records ( punch-in/out times)
  - Leave types (CL, EL, SL, PL, ML, WFH)
  - Attendance summaries per employee per month

- [x] **Integration Points:**
  - Attendance totals flow into payroll calculations
  - Overtime calculation based on attendance
  - Leave balance deduction

- [x] **UI Components (Dioxus):**
  - Attendance dashboard
  - Leave request/approval flow
  - Attendance export (CSV/Excel)

### Phase 3: Employee Self-Service Portal ✅ (Backend Complete, Rust/Dioxus Frontend In Progress)
**Goal:** Employees can access their data and perform actions independently

- [x] **ESS Features (Backend):**
  - View payslips (download/print)
  - Check leave balances
  - Submit leave requests
  - View attendance records
  - Tax declarations (80C, 80D investments)
  - Download Form 16
  - Update personal information

- [x] **API Endpoints for Frontend (Backend Complete):**
  - `GET /api/v1/employee-self/profile` - current employee profile
  - `GET /api/v1/employee-self/payslips` - list payslips
  - `GET /api/v1/employee-self/tax-declarations` - view/manage declarations
  - `POST /api/v1/employee-self/leave-request` - submit leave request
  - `GET /api/v1/employee-self/leave-balances` - leave balance checks
  - `GET /api/v1/employee-self/attendance/summary` - attendance summary

- [ ] **Frontend Pages (Rust/Dioxus In Progress):**
  - [ ] Employee profile page
  - [ ] Payslip history with download
  - [ ] Leave management interface
  - [ ] Tax declaration form

### Phase 4: AI HR Assistant (NAVOS Equivalent) - FUTURE PLAN (Est. 3-4 months)
**Goal:** Conversational AI for HR tasks

- [ ] **LLM Integration (Future Plan):**
  - Choose LLM provider (OpenAI, Anthropic, or open-source) for NAVOS equivalent
  - Define HR-specific prompts and constraints
  - Role-based permission filtering

- [ ] **Core Capabilities (Future Plan):**
  - "Grant leave to [employee]" → API call to create leave request
  - "Show my leave balance" → Query leave model
  - "Generate my payslip for March" → API call + file download
  - "Update my tax declarations" → Redirect to ESS form
  - "Who is my manager?" → Query org structure

- [ ] **Safety & Guardrails (Future Plan):**
  - Input validation and sanitization
  - Role-based access checking
  - Audit log of AI actions
  - Fallback to manual API calls for complex operations

- [ ] **UI (Future Plan - Dioxus):**
  - Chat interface within the app
  - Quick suggestions/commands
  - History of interactions

### Phase 5: Recruitment & Onboarding (Est. 3-4 months) ✅ (Rust/Dioxus Implementation Active)
**Goal:** Full hire-to-onboard pipeline

- [x] **Recruitment Module (Dioxus):**
  - Job posting functionality
  - Candidate pipeline (stages: applied → screened → interviewed → offer → hired)
  - Interview scheduling
  - Offer letter generation
  - Candidate communication templates

- [x] **Onboarding Workflow (Dioxus):**
  - New hire profile creation
  - Document collection (ID proof, address proof, bank details)
  - Equipment assignment (laptop, accessories)
  - System access provisioning (groups, permissions)
  - 30-60-90 day checklist

- [x] **API & UI (Dioxus Complete):**
  - Job creation and candidate management endpoints
  - Onboarding checklist with progress tracking
  - Document upload and storage

### Phase 6: Performance Management & Offboarding (Est. 2-3 months) 🆕 (Rust/Dioxus Complete)
**Goal:** Complete employee lifecycle management

- [x] **Performance Management (Dioxus Complete):**
  - Goal setting (OKRs, SMART goals)
  - Review cycles (quarterly/annual)
  - Rating system (1-5 scale)
  - Feedback collection (peers, self, managers)
  - Performance review documentation

- [x] **Offboarding (Dioxus Complete):**
  - Exit interview scheduling
  - Offboarding checklist (equipment return, access revocation)
  - Final settlement calculation
  - Alumni record maintenance

- [x] **HR Help Desk (Dioxus Complete):**
  - Ticket-based HR support
  - Request categories (leave, policy, payroll, etc.)
  - SLA tracking
  - Knowledge base integration

---

## Prioritization & Timeline Summary

| Phase | Duration | Key Deliverables | Business Value |
|---|---|---|---|
| **1: Payroll & Compliance** | 3-4 months | Core payroll, statutory calculations, payslips | High - immediate revenue/compliance driver |
| **2: Attendance & Time Tracking** | 2-3 months | Biometric/GPS integration, leave management | High - feeds payroll, regulatory requirement |
| **3: Employee Self-Service** | 2-3 months | ESS portal, payslip downloads, leave requests | Medium-High - reduces HR overhead |
| **4: AI HR Assistant** | 3-4 months | Conversational NAVOS equivalent | Medium - differentiates product, improves UX |
| **5: Recruitment & Onboarding** | 3-4 months | Full hire-to-onboard pipeline | Medium - growth/enablement feature |
| **6: Performance & Offboarding** | 2-3 months | Full lifecycle completion | Medium - comprehensive HR suite |

**Total Estimated Timeline:** 16-24 months for full greytHR parity (Rust/Dioxus migration in progress)  
**Minimum Viable Product (first 6 months):** Payroll + Attendance + basic ESS (Rust/Dioxus frontend)

---

## Success Metrics

- **Payroll processing time:** Reduction from days to hours (one-click close)
- **Attendance accuracy:** >95% punches correctly captured and reconciled
- **ESS adoption:** >50% of employees regularly use self-service portal within 3 months of launch
- **AI assistant satisfaction:** >70% of AI queries resolved without human intervention
- **Compliance:** Zero statutory filing penalties; all returns filed on time
- **User satisfaction:** NPS > 40 for HR teams using the platform

---

## Technical Notes & Considerations

### Infrastructure
- Current: PostgreSQL + Redis docker-compose
- May need: Additional schemas for payroll/attendance, possibly separate database or schema segregation
- Consider: Payroll data encryption (salary information is sensitive). Rust/Dioxus provides memory safety guarantees and type safety at compile time.

### Security
- Salary data requires restricted access (HR + management only)
- PII (Personal Identifiable Information) handling per GDPR/India privacy laws
- Audit logging for all payroll and attendance changes

### Integration Points
- **Existing:** Docker compose, nginx, domain routing already in place
- **New:** Possibly integrate with biometric hardware APIs (if Phase 2 requires)
- **External:** Government portals for statutory filing (may require partnerships or screen-scraping)

### Testing Strategy
- Backend: Payroll calculation unit tests, attendance reconciliation tests
- Frontend: ESS portal UI tests (Dioxus DRS DDX), paylip download flow tests - Rust components replacing React
- End-to-end: Full payroll run from salary setup → payslip generation → statutory reporting

### Roadmap Flexibility
- Phases can overlap (e.g., attendance can start while payroll foundation is being built). Rust/Dioxus allows gradual component replacement without full rebuilds
- Priority may shift based on user feedback and market demands. Rust/Dioxus memory safety reduces runtime bugs
- Open source nature allows community contributions for non-core features. Rust's package manager (crates.io) ensures dependency security