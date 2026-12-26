# React-to-Rust Frontend Migration Plan

## Purpose

This document plans a feature-preserving migration of the existing browser frontend from React 19/TypeScript/Vite to a Rust-based web frontend. It is both a migration roadmap and an acceptance-test inventory: each current page, shared component, state store, hook, and client utility has a stated purpose and a behavior-level parity check.

This is a plan and test specification, not evidence that the migration has started or that the tests below already exist.

## Current system (verified in this repository)

- `frontend/src/main.tsx` mounts the React application; `frontend/src/App.tsx` provides TanStack Router, React Query, toast rendering, theme application, session timeout checks, and refresh-token restoration.
- `frontend/src/router.tsx` defines public routes and the `/app` route tree.
- `frontend/src/lib/api.ts` is the shared Axios client. It adds authentication and CSRF headers and retries eligible 401 responses after a refresh-token request.
- `frontend/src/stores/` contains auth, workspace, session, theme, and toast state; `frontend/src/hooks/` contains auth, dashboard data, demo detection, toast, and WebSocket hooks.
- The backend is a separate Python 3.12 FastAPI service under `backend/`. API routes are assembled in `backend/app/api/v1/__init__.py`; database access and services remain backend concerns.
- `frontend/package.json` identifies the current client stack (React, Vite, TypeScript, TanStack Router, Zustand, Tailwind, TipTap, Recharts and related packages). `frontend/Dockerfile`, `frontend/vite.config.ts`, `docker-compose.yml`, and `infra/nginx.conf` are deployment/build inputs to review during migration.
- Current frontend tests are mostly unit tests for shared UI, stores, hooks and `cn`; the repository has no page-level frontend acceptance suite in `frontend/src`.

## Recommendation and decision gate

**Recommended target: Dioxus, compiled to WebAssembly and rendered as a client-side browser application.** This matches the repository's existing SPA and keeps the Python API as the service boundary. It avoids introducing a Rust server or changing backend behavior as part of a frontend rewrite.

This is a recommendation, not a measured framework comparison. Before implementation, confirm the team's Rust/WASM experience and deployment constraints. Yew is another browser/WASM option. Dioxus enables shared UI code across web, Android, iOS, and desktop when native targets are required. This project currently declares a browser frontend, so cross-platform targets should not be assumed.

## Goals and non-goals

### Goals

- Preserve the currently implemented user-visible workflows, navigation destinations, API contracts, authorization expectations, loading/error/empty states, and responsive behavior.
- Establish observable acceptance tests before replacing React modules.
- Migrate incrementally with the React application deployable until corresponding Rust routes and workflows pass parity checks.
- Keep FastAPI, database models, migrations, and business logic unchanged unless a separately approved integration issue makes a backend change necessary.

### Non-goals

- Rewriting the backend or moving business logic into the browser.
- Adding desktop/mobile targets, SSR, a new product feature, or an API redesign.
- Treating static mock/catalog UI as a live third-party integration. Verify any such claim before writing an acceptance test that assumes a real external service.

## Proposed architecture and migration sequence

1. **Baseline and contracts.** Record the existing public and authenticated routes from `frontend/src/router.tsx`; capture request paths, methods, headers, payloads, and response assumptions from `frontend/src/lib/api.ts`, `frontend/src/hooks/`, and the page/component call sites. Run current React tests and build before migration to distinguish baseline defects from regressions.
2. **Rust/WASM shell.** Add a separate Rust frontend workspace (exact directory and bundler to be chosen during implementation), select a Leptos-compatible WASM build/serve toolchain, and prove production asset output and SPA fallback behavior without replacing the production entry point.
3. **Shared foundations.** Implement route handling, API client/error decoding, auth refresh behavior, persisted workspace/theme/session state, notifications/toasts, and shared UI primitives. Use the cross-cutting tests below before porting feature pages.
4. **Public and workspace workflows.** Port public authentication/onboarding and workspace/project/document routes in small vertical slices. Keep React as the active implementation for routes not yet verified in Rust.
5. **Project execution and collaboration.** Port issue/board/backlog/sprint/roadmap/Gantt/automation/dashboard workflows, then comments, attachments, crosslinks, search, and notifications. Keep server-side authorization authoritative.
6. **Parity, cutover, rollback.** Run the full acceptance matrix on the Rust client against a test backend; verify deep links, assets, deployment proxying, accessibility, and browser behavior. Switch the frontend entry point only after critical journeys pass. Keep the prior React deployment revision available for rollback; remove React code/dependencies only after the Rust release is stable and rollback no longer requires them.

### Deployment and compatibility checks

- Preserve backend origin and HTTP/WebSocket routes configured by `VITE_API_URL` and `VITE_WS_URL` in the current client; choose equivalent build-time/runtime Rust-client configuration deliberately.
- Confirm production Nginx serves the WASM bundle and static assets with SPA route fallback and correct MIME types. Do not assume development-server behavior proves deployment behavior.
- Keep token handling in line with existing contracts and security expectations; do not put refresh tokens in URLs or weaken backend authorization.
- Confirm required browser APIs and minimum browsers for WebAssembly, WebSocket, local storage, file upload/download, keyboard interaction, and the rich-text editor.

## Cross-cutting acceptance tests

Run these against the Rust client with deterministic fixtures or a controlled test API. Assert user-observable behavior and the existing API contract; avoid tests that merely assert implementation-specific Rust types.

| ID | Workflow | Acceptance test |
|---|---|---|
| X-01 | Public route and SPA fallback | Open `/`, `/login`, and `/register` directly and by in-app navigation; each renders its matching screen. Refresh each URL on the production-like static host and confirm it returns the app rather than a server 404. |
| X-02 | Authenticated route | With a valid session, open an `/app` route and confirm the app layout and requested page render. Without a valid session, confirm protected behavior matches the current application and does not expose protected data. |
| X-03 | Route parameters | Open project, issue, space, and page detail routes with fixture identifiers; confirm the page uses the matching identifier and handles an unknown identifier with the existing error/not-found behavior. |
| X-04 | Login and registration | Submit valid and invalid form data; confirm the existing API endpoint and payload contract, visible success/error feedback, and navigation after success. |
| X-05 | Refresh and expiry | Start with a stored refresh token; verify successful refresh restores the session. Simulate refresh failure and verify stored credentials are cleared and authenticated state is removed. Simulate concurrent eligible 401 responses and verify requests do not create a refresh storm or remain unresolved. |
| X-06 | Logout and session timeout | Log out and confirm auth state and persisted refresh token are cleared. When auto-logout is enabled, advance a controlled clock past the configured timeout and confirm logout; when disabled, confirm it does not fire. |
| X-07 | Workspace persistence | Select a workspace, reload, and confirm the selected workspace id/name restore. Clear workspace state and confirm the persisted selection is removed. |
| X-08 | Theme and appearance | Switch light/dark theme and confirm the document theme updates and persists as before. Exercise appearance controls and verify stored preferences and selected values survive reload where currently persisted. |
| X-09 | API client behavior | Verify bearer token is attached when authenticated and mutating HTTP requests carry the current CSRF header. Verify ordinary GET requests are not given the mutating-request CSRF header. |
| X-10 | API loading/error/empty states | For each data-backed page, exercise pending, successful-empty, successful-populated, and failed API responses; verify loading ends and the user receives the page's intended empty/error feedback without stale data being misrepresented as fresh. |
| X-11 | Notifications and WebSocket | With a valid token, verify the client connects to the configured socket, dispatches recognized events to their handlers, ignores ping/pong as appropriate, sends ping keepalives, reconnects after disconnect, and cleans up on unmount/logout. |
| X-12 | Keyboard and accessibility | Navigate header, sidebar, forms, dialogs, toggles, board controls, and editor toolbar without a pointer. Confirm focus is visible, controls have accessible names, dialog focus/escape behavior works, and state changes are exposed accessibly. |
| X-13 | Responsive layout | Exercise public and authenticated layouts at narrow mobile, tablet, and desktop viewport widths. Confirm navigation, forms, tables/boards, dialogs, charts, and page content remain usable without clipped primary actions. |
| X-14 | Static assets and production build | Build the Rust/WASM client in the production configuration; serve the output from the production-like host, load CSS/WASM/fonts/images, open a nested route directly, and check browser console/network for missing assets or MIME errors. |
| X-15 | Authorization boundaries | As users with permitted and unpermitted workspace/project access, exercise data and mutations; verify the UI handles API denial and never treats client-side visibility as authorization. |
| X-16 | Regression comparison | For every matrix row, execute the same fixture and actions against the current React version and the Rust version; compare route, visible state, API calls/mutations, and result. Investigate intentional differences rather than silently accepting them. |

## Feature-by-feature migration and acceptance-test inventory

Each acceptance case below is a target test to implement for the Rust client. “Preserve” means match the current behavior/API contract, not copy a visual implementation. Files are listed as paths from the repository root.

### Application entry and route modules

| Current module | Current purpose | Rust parity acceptance test |
|---|---|---|
| `frontend/src/main.tsx` | React DOM bootstrap and global stylesheet entry. | Start the production WASM app from the configured root element; verify one application mount, global styles load, and startup errors are visible rather than leaving a blank page. |
| `frontend/src/App.tsx` | App-level query/router providers, theme application, refresh restoration, session timeout, toast container. | Run X-05 through X-08; additionally verify route rendering is wrapped by the app providers and a failed initial refresh ends loading instead of hanging. |
| `frontend/src/router.tsx` | Public and `/app` route declarations, including project/issue/space/page parameter routes. | Enumerate and open every registered route below, including deep links and parameters; unknown routes follow the chosen equivalent not-found behavior. |
| `frontend/src/pages/LandingPage.tsx` | Public product introduction with section navigation and registration/sign-in links. | Verify primary CTA navigates to registration, sign-in links to login, in-page section links land on their section, and the page is usable on mobile and keyboard. |
| `frontend/src/pages/LoginPage.tsx` | Login form, demo-login path, and navigation to a workspace or onboarding. | Submit valid/invalid credentials; confirm API errors are visible, successful login stores session state, and navigation selects existing workspace or onboarding according to response. Test password visibility and forgot-password link. |
| `frontend/src/pages/RegisterPage.tsx` | Account registration form. | Submit valid and invalid registration values; verify server validation feedback, successful auth/session handling, and subsequent navigation match current behavior. |
| `frontend/src/pages/ForgotPasswordPage.tsx` | Request password-reset flow. | Submit a valid email and an invalid/failed response; verify the request and user feedback without exposing whether an account exists beyond current API behavior. |
| `frontend/src/pages/ResetPasswordPage.tsx` | Set a password using the reset flow. | Submit a valid reset token/password and an expired/invalid token; verify success/error feedback and navigation behavior against current API responses. |
| `frontend/src/pages/AcceptInvitationPage.tsx` | Inspect and accept an invitation identified by route token. | Open with valid, expired, and invalid invitation tokens; verify invitation details, acceptance result, and error state; ensure the token route parameter is the one submitted. |
| `frontend/src/pages/OnboardingPage.tsx` | Initial workspace setup after account registration or when no workspace exists. | Complete required workspace setup and verify workspace creation, persisted selected workspace, and navigation into the app; cover validation and API failure. |
| `frontend/src/pages/app/DashboardPage.tsx` | Workspace dashboard with project/issue summaries, counts, activity, status distribution, and velocity. | Load populated, empty, and partially failing dashboard datasets; verify counts/charts/activity correspond to fixtures and project links open the matching project. |
| `frontend/src/pages/app/ProjectsPage.tsx` | Workspace project listing. | Load projects, empty state, and API error; verify selecting a project opens its detail and displayed project fields match the response. |
| `frontend/src/pages/app/ProjectDetailPage.tsx` | Project summary, sprint management, and issue creation/listing. | Create an issue and verify it appears after reload; exercise sprint create/start/complete/delete actions and failure feedback; confirm project route key is used in requests. |
| `frontend/src/pages/app/IssueDetailPage.tsx` | View/edit issue details and perform issue-related actions. | Open a fixture issue by project/issue keys; verify fields render, edits/actions submit the expected mutation, status/error response updates the view, and unknown issue is handled. |
| `frontend/src/pages/app/BoardPage.tsx` | Kanban board with sortable issues, status columns, swimlane and sprint-related data. | Drag an issue to another status and verify the corresponding mutation and resulting column; exercise configured swimlane and empty/loading states, and ensure invalid drops do not corrupt the board. |
| `frontend/src/pages/app/BacklogPage.tsx` | Prioritized backlog, issue ordering/edit actions, and sprint assignment. | Reorder issues and assign/unassign to a sprint; verify persisted ordering/assignment after refetch and handle rejected mutations without losing the original data. |
| `frontend/src/pages/app/GanttPage.tsx` | Date-based issue/sprint timeline with status and overdue visualization. | Given dated and undated issues, verify bars align to dates, status styles match, and overdue items are identified; resizing/scrolling must keep labels and bars aligned. |
| `frontend/src/pages/app/EpicsRoadmapPage.tsx` | Epics grouped by sprint, including backlog and child issue progress. | Load epics with sprint, backlog, and child issues; verify grouping, counts, and progress; verify no-backlog and no-epic cases render safely. |
| `frontend/src/pages/app/AutomationPage.tsx` | Create/manage automation rules and inspect execution history. | Create, enable/disable, edit/delete as supported, and inspect executions; verify trigger/action choices and API validation errors; ensure execution history matches server response. |
| `frontend/src/pages/app/SpacesPage.tsx` | List workspace documentation spaces. | Load populated/empty/error results; open a space and verify its route key is used. |
| `frontend/src/pages/app/SpacePage.tsx` | Browse a space's page hierarchy and use page templates/create page flows. | Expand/collapse tree branches, open a page, create from a template and create a blank page; verify parent/space identifiers and resulting page listing. |
| `frontend/src/pages/app/PageCreatePage.tsx` | Create a page in a selected space, with parent/template context. | Create a page with valid title/body and optional parent/template; verify validation errors, successful route to the created page, and failure recovery. |
| `frontend/src/pages/app/PageDetailPage.tsx` | Read/edit page content, use rich editor, comments/attachments, and view/restore versions. | Load a page with versions; edit and save content, preview history, restore a previous version as a new version, and verify comments/attachments tabs retain the selected page context. |
| `frontend/src/pages/app/SearchPage.tsx` | Search across workspace content. | Search for matching and non-matching terms; verify results link to the correct issue/page and failures/empty queries follow existing behavior. |
| `frontend/src/pages/app/NotificationsPage.tsx` | View and act on in-app notifications. | Load unread/read notifications, open a linked target and apply available read/clear actions; verify unread count/state updates and errors are reported. |
| `frontend/src/pages/app/NotificationPrefsPage.tsx` | Configure per-event notification preferences and mute behavior. | Toggle each preference and mute option, reload, and verify persisted server/store state; simulate a rejected save and confirm the UI reflects the actual saved state. |
| `frontend/src/pages/app/InvitePage.tsx` | Invite workspace members and list/manage invitations. | Submit a valid/invalid invite, verify response feedback and invitation list refresh, and test any available cancellation/resend actions against current API behavior. |
| `frontend/src/pages/app/WorkspaceSettingsPage.tsx` | Manage workspace members, roles, and invitations. | Change a permitted member role and verify the server result; test unauthorized/demo restrictions, invitation operations, empty list, and API error feedback. |
| `frontend/src/pages/app/ProfilePage.tsx` | Manage user profile and session-related preferences. | Update profile fields and session settings; reload to verify persisted values and confirm validation or save errors are surfaced. |
| `frontend/src/pages/app/SecurityPage.tsx` | Change password, manage API tokens, and review/revoke sessions where supported. | Exercise successful and rejected password change, token create/revoke, and session revocation; verify secrets are not rendered after their allowed display and demo restrictions are respected. |
| `frontend/src/pages/app/AppearancePage.tsx` | Choose appearance, date format, language, and default project view using page-local appearance state. | Change each offered preference and verify selected state and persistence across reload; ensure theme selection affects the application shell. |
| `frontend/src/pages/app/PluginsPage.tsx` | Browse a static plugin/catalog UI with categories and status labels. | Filter catalog by each category and “All”; verify listed items and status labels match the current catalog data. Do not assert third-party installation/integration unless implemented separately. |
| `frontend/src/pages/app/AboutPage.tsx` | Present product/about information in sections. | Verify all current sections and intra-page navigation render and are accessible; treat copy as content, not a runtime integration. |
| `frontend/src/pages/app/ApiDocsPage.tsx` | Fetch/render API OpenAPI information and endpoint groups. **Not imported or registered in `frontend/src/router.tsx` at the time of this inventory.** | First decide whether this page is intentionally unexposed. If retained, register an explicit route and test successful spec rendering, method/tag grouping, and unavailable-spec feedback; if not retained, record that decision rather than silently dropping a file. |

### Shared components

| Current module | Current purpose | Rust parity acceptance test |
|---|---|---|
| `frontend/src/components/layout/AppLayout.tsx` | Authenticated shell with sidebar, topbar, and nested route outlet. | Open two authenticated routes and verify shell persists while page content changes; check scrolling and narrow viewport layout. |
| `frontend/src/components/layout/Sidebar.tsx` | Primary navigation, settings links, collapse state, unread notification badge, logout. | Follow each visible link, collapse/expand, verify unread badge from API, and logout; keyboard users can reach and activate all actions. |
| `frontend/src/components/layout/Topbar.tsx` | App topbar and keyboard-shortcuts help dialog. | Open/close shortcut help with its button and documented keyboard controls; confirm dialog dismissal, focus behavior, and actions do not trigger while typing in an input. |
| `frontend/src/components/attachments/AttachmentSection.tsx` | List and upload attachments associated with an issue/page target. | Upload an allowed file to each target type, verify it appears in the list and download link resolves; cover empty list, upload failure, and unavailable file. |
| `frontend/src/components/comments/CommentSection.tsx` | Display/add comments for a target entity. | Render existing comments, submit a comment, verify it appears once with correct target association; cover empty/error state and submission failure. |
| `frontend/src/components/crosslink/IssuePageRefs.tsx` | Manage issue↔page references and page↔issue references. | Add/remove each supported relation type and verify both directions show consistent links; test empty search and server rejection. |
| `frontend/src/components/crosslink/LinkedSpacesTab.tsx` | View and manage spaces linked to a project. | Link an available space, verify it appears in linked list; unlink and verify removal; handle no available spaces and API error. |
| `frontend/src/components/editor/RichEditor.tsx` | TipTap rich-text editor with toolbar, slash commands, custom status/embed nodes, and export actions. | Verify formatting commands and selection behavior, slash palette insertion, custom nodes, controlled content updates, read-only mode, and exports produce content corresponding to the editor. |
| `frontend/src/components/emoji/Emoji.tsx` | Render a named emoji asset from the local emoji map. | Render every supported name and verify correct asset/accessible fallback for unknown names and custom size/class. |
| `frontend/src/components/ui/Avatar.tsx` | Render an avatar from a name with shared styling. | Verify initials/fallback and supplied class styling for names including blank/multiword values. |
| `frontend/src/components/ui/Button.tsx` | Shared button variants/sizes and optional Radix `Slot` child composition. | Verify variants, sizes, disabled behavior, forwarded button props, keyboard activation, and `asChild` renders a single composed interactive element. |
| `frontend/src/components/ui/Card.tsx` | Shared card, header, title, and content primitives. | Render primitives with custom attributes/classes and verify semantic nesting and composed styles. |
| `frontend/src/components/ui/CoffeeMascot.tsx` | Animated beverage mascot used in login presentation with beverage/focus/loading props. | Render each supported beverage and test that focus/loading props update the corresponding visual state without blocking form interaction; honor reduced motion if the migration adds animation. |
| `frontend/src/components/ui/Input.tsx` | Shared input primitive forwarding native input props/ref and class composition. | Verify label association, value/change, required/disabled/type props, focus, and forwarded attributes. |
| `frontend/src/components/ui/Modal.tsx` | Controlled dialog with title, children, and size options. | Open/close through controlled state; verify focus entry/return, Escape and backdrop behavior as implemented, title association, and each size. |
| `frontend/src/components/ui/Spinner.tsx` | Shared loading indicator. | Verify it renders with default/custom class and has an accessible loading label in migrated usage. |
| `frontend/src/components/ui/ToastContainer.tsx` | Render toast-store messages and their type-specific presentation/dismissal. | Add success, error, and info toasts; verify appearance, timeout/dismissal behavior as implemented, and screen-reader announcement. |

### State stores

| Current module | Current purpose | Rust parity acceptance test |
|---|---|---|
| `frontend/src/stores/authStore.ts` | Holds access/refresh tokens, user identity, loading/auth state; persists/removes refresh token in local storage. | Set tokens/user, verify authenticated state and persisted refresh token; logout clears all auth state and stored token; startup refresh result updates loading state. |
| `frontend/src/stores/workspaceStore.ts` | Persists selected workspace id and name. | Set, reload, and clear the workspace; verify both fields remain consistent and clearing removes persisted selection. |
| `frontend/src/stores/sessionStore.ts` | Stores auto-logout preference/duration and login time. | Set preference and duration, record login time, reload, and verify timeout flow uses those values; disabled auto-logout does not expire the session. |
| `frontend/src/stores/themeStore.ts` | Holds light/dark theme preference. | Switch each theme and verify application theme state updates and persists/reloads as current implementation specifies. |
| `frontend/src/stores/toastStore.ts` | Adds/removes typed toast notifications. | Add success/error/info notices, remove one by id, and verify unrelated notices remain in order. |
| `frontend/src/pages/app/AppearancePage.tsx` (`useAppearanceStore`) | Page-local persisted appearance settings store. | Verify offered date/language/default-view options survive reload and selected values are reflected in controls. |
| `frontend/src/pages/app/NotificationPrefsPage.tsx` (`useNotifPrefsStore`) | Page-local notification-preference and mute state store. | Update preferences/mute state, reload, and verify values match the persisted representation and server behavior. |

### Hooks and shared client utilities

| Current module | Current purpose | Rust parity acceptance test |
|---|---|---|
| `frontend/src/hooks/useAuth.ts` | Exposes auth state/actions used by components. | Consume auth state before and after login/logout; verify subscribers update and user/token state is consistent with the auth store. |
| `frontend/src/hooks/useDashboard.ts` | Queries workspace projects/issues/statuses/counts/activity/velocity and derives status distribution. | With deterministic API fixtures, verify query keys are workspace-scoped, empty project lists avoid issue/status requests, counts and distribution match fixtures, and loading/error behavior is visible. |
| `frontend/src/hooks/useIsDemo.ts` | Detects demo-mode state for UI restrictions. | Exercise demo and ordinary accounts; verify only demo state activates the same restrictions/banners as the current UI. |
| `frontend/src/hooks/useToast.ts` | Provides the toast store's add-toast action. | Trigger success/error/info via the consumer and verify the matching toast appears and can be removed. |
| `frontend/src/hooks/useWebSocket.ts` | Authenticated WebSocket connection, event dispatch, keepalive, reconnect, send. | Run X-11 with fake socket and controlled timers; confirm handler dispatch, ping, reconnect, and cleanup when token changes or component unmounts. |
| `frontend/src/lib/api.ts` | Shared Axios instance and request/response interceptors. | Run X-05 and X-09 with mocked transport; verify base URL, headers, excluded auth endpoints, one refresh flow, queued request resolution/rejection, and logout after refresh failure. |
| `frontend/src/lib/utils.ts` (`cn`) | Combines conditional class values and merges conflicting Tailwind utilities. | Port the behavioral cases in `frontend/src/lib/__tests__/utils.test.ts`: combine classes, omit false values, let later conflicting utility win, accept arrays, and return empty string for no inputs. |

## Existing tests to use as migration references

These are the existing frontend test modules at the time this plan was written. Preserve their behavioral assertions in Rust-appropriate tests; do not assume they cover whole-page workflows:

- `frontend/src/components/emoji/__tests__/Emoji.test.tsx`
- `frontend/src/components/ui/__tests__/Avatar.test.tsx`
- `frontend/src/components/ui/__tests__/Button.test.tsx`
- `frontend/src/components/ui/__tests__/Card.test.tsx`
- `frontend/src/components/ui/__tests__/Input.test.tsx`
- `frontend/src/components/ui/__tests__/Modal.test.tsx`
- `frontend/src/components/ui/__tests__/Spinner.test.tsx`
- `frontend/src/hooks/__tests__/useAuth.test.ts`
- `frontend/src/hooks/__tests__/useToast.test.ts`
- `frontend/src/lib/__tests__/utils.test.ts`
- `frontend/src/stores/__tests__/authStore.test.ts`
- `frontend/src/stores/__tests__/themeStore.test.ts`
- `frontend/src/stores/__tests__/toastStore.test.ts`

Add route-level and end-to-end coverage for the matrix; the inventory above is the acceptance scope, not a claim that the current test suite already exercises those flows.

## Migration completion criteria

- Every currently registered public and authenticated route has an explicit Rust implementation or a documented, approved removal/deferral decision.
- Every module in the inventory has its acceptance case passing, including failure, empty, and permission-denied paths where relevant.
- Existing backend API and WebSocket contracts continue to work without unapproved backend changes.
- Production build and production-like serving pass X-14; no critical console errors, missing assets, or broken deep links remain.
- Security-sensitive auth/authorization behavior and keyboard access pass the cross-cutting cases.
- The React version remains available for rollback until the Rust client is accepted and deployed stably.
