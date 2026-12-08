# Spec: Demo Mode (Demo Workspaces)

Status: draft. Database setup applied 2026-12-04 (§5.7); no app code yet. All owner decisions resolved 2026-12-04 (§9).
Labels: ready-for-implementation
Sources (authoritative): `docs/features/auth-demo-invitations/design.md` ("DD"), `docs/features/auth-demo-invitations/combined-spec.md` ("CS"), `docs/glossary.md`
Sibling features (specified in the sources, implemented after Demo Mode): **Authentication**; **Invitations** (incl. Membership & Roles)

> Covers Demo Mode only, plus the minimum of Authentication it depends on, pulled forward as the **Identity Foundation** (§3, §5.1–§5.2). Everything else about Authentication and Invitations stays in the sources.
>
> References: **DM-n** = requirement (§4) · **Qn** = owner decision (§9) · **Cn** = source conflict (§8).

---

## 1. Purpose

Recruiters must reach a populated, interactive Workspace in one click from the landing page, with no sign-up or email (DD R1). The current demo fails because:

| Problem today | Cause |
|---|---|
| Visitors share and overwrite each other's data | One module-level in-memory object (`demoData.ts:992`) |
| Data lost on restart/redeploy; no reset | In-memory only |
| Overdue, Health and Insights drift daily | Fixtures use absolute Jul–Oct 2026 dates |
| Demo doesn't prove the real system works | ~2,000 lines re-implement the backend (52 `isDemoMode` branches, `demoDataService.ts`) |

**Solution (DD §6.2, decided):** **Try the demo** signs the visitor in as a **Supabase anonymous user**; the backend seeds a **private Workspace in the real database** from the existing fixtures, with fresh IDs and dates shifted to "now". The visitor then uses the same routes, services, triggers and Insight pipeline as a registered user. The old in-memory demo is deleted.

## 2. Terms

Glossary terms (Workspace, Workspace Owner, Member, Role, Project, Section, Task, Assignee, Dependency, Task History, Insight, Project Health, Working Hours, …) are used as defined in `docs/glossary.md`. Additionally:

| Term | Meaning |
|---|---|
| **Demo Mode** | This feature. |
| **Demo Workspace** | A temporary Workspace owned by an anonymous user, pre-filled with fictional Members (DD §6.3; add to `docs/glossary.md` when shipped). **The anonymous owner is the only marker**; there is no schema flag. |
| **Anonymous user** | A Supabase Auth user created by `signInAnonymously()`: no email; JWT has `is_anonymous = true`. |
| **Demo visitor** | A person using an anonymous session. |
| **Persona** | A global, fictional `app_user` row reused as a Member of every Demo Workspace. Has no `auth.users` row, so it can never sign in. |
| **Fixtures** | Static demo data in `backend/src/demo/demoData.ts`; seed input only after this change. |
| **Seeding** | Copying the fixtures into the caller's Workspace (§5.4). |
| **Main Project** | *Atlas Mobile Launch*: the only seeded Project and where the visitor lands (Q4). |

## 3. Feature boundaries

The sources order the work Authentication → Demo → Membership → Invitations (CS phases, provisional). The owner decided **Demo Mode ships first** (C1). Demo Mode needs real identity (anonymous sign-in, verified JWTs) and the database lockdown (the anon key ships to the browser), so those move here as the **Identity Foundation**. Authentication later adds email/password *on top of* it without replacing it.

| Responsibility | Owner | Notes |
|---|---|---|
| Anonymous sign-in, seeding, reset, expiry/purge, personas, demo banner, removal of the old demo | **Demo Mode** | This spec |
| Frontend Supabase client + session provider, Bearer interceptor, JWT `requireUser` with `isAnonymous`, `X-User-Id` removal, RLS lockdown, `handle_new_user` supporting anonymous users, top-level router (`/`, `/app/*`), landing page shell, API test harness, baseline migration | **Identity Foundation** (shared; delivered by Demo Mode) | §5.1–§5.2, only as far as Demo Mode needs. Later features extend it and must not rewrite it. |
| Email/password sign-up and sign-in, `/login`, `/signup`, email confirmation, custom SMTP, `RedirectIfSignedIn`, sign-up name metadata, password reset (deferred) | **Authentication** | CS "Authentication"; DD §6.1 |
| Workspace Role enforcement, workspace-member routes, Members page, Project Members dialog, Invitations, `/invite/:token`, disabling Invite for anonymous users | **Invitations (incl. Membership & Roles)** | CS "Membership and Roles", "Invitations"; DD §6.3 (grouped under its heading), §11 |
| Project creator becomes Project Admin, `requireProjectManager`, backfill migration | Membership; **already done** (code uncommitted on this branch; backfill applied 2026-12-04, §5.7) | Demo Mode relies on it: the visitor is Project Admin of the seeded Project (§5.4). |

Out of scope: §12.

## 4. Requirements

IDs are referenced by the tests (§10).

### Entry and landing
- **DM-1** Public landing page at `/` (redesigned in ticket 16, revisions 2 to 4): a page in the burgundy brand that makes Insights its highlight, framed by burgundy "bookends" in the primary colour with a white middle; burgundy, rose and white are its only colours. In order: the burgundy **hero** with the headline "Not just what's late. Why it's late.", a one-sentence pitch, a primary **Try the demo — no sign-up** button with helper text "Your own private Demo Workspace with sample data. Deleted after 7 days." and a secondary link to the source repo, beside a **hero visual** that is an explainer, not example data: under the caption "A status board shows", a placeholder Task (grey bars for its title and Assignee, with the app's real Blocked Status badge and Overdue label), and under "Flowsight shows why", three Insight lines, one each for Waiting ("How long it's sat idle: in total, right now, and how many times."), Handoff ("How often it lost its Assignee, and how long it sat unassigned.") and Focus ("How many Tasks its Assignee has been working on simultaneously."). It has no real Project, Section or Task names, no Insight cards and no figures; both halves are always visible (no wipe or toggle), and there is no separate Insights section. On white: **What it does**, its intro above a full-width browser-style frame with two buttons, **Insights** and **Task table**, switching between real 2x WebP screenshots of the demo (the Atlas overview's Project intelligence cards, and the Engineering Section's task table), then four one-line feature blocks (Plan Projects · Project Health · Insights · Task History); **Built with**, a strip of tool icons in brand colour, each with its name shown beneath. Last, a **burgundy footer** with "Built by Vismaya Gowda" and GitHub, LinkedIn and email links. The hero enters with a staggered fade and de-blur (its visual shows the card first, then the three Insight lines one by one, animating transform, opacity and filter only), blocks reveal on scroll, and every animation is off under `prefers-reduced-motion`, so everything is shown from the first paint. Text keeps AA contrast throughout. No testimonials, pricing or invented stats. **Sign up / Sign in are not shown until Authentication ships** (Q1; an interim departure from DD §6.4's "all three actions visible").
- **DM-2** With an anonymous session, the landing page shows **Continue your demo** (primary) instead of Try the demo.
- **DM-3** On mount, the landing page fires a background `GET /health` to wake a sleeping free-tier backend. No UI effect; failures ignored.
- **DM-4** `/app/*` requires a session (anonymous now; real ones too once Authentication ships), else redirects to `/`. Unknown paths redirect to `/`.

### Setup
- **DM-5** Try the demo: anonymous sign-in → `POST /api/demo/workspace` → `/app` showing the Main Project's overview with Insights visible. Insights are computed by the overview's first Insights request (§5.9), so the panel may fill in just after the core content.
- **DM-6** During setup the button shows "Setting up your demo workspace…" and ignores clicks. On failure it shows an error with **Retry**.
- **DM-7** Setup is idempotent and seeds **at most once per Workspace**: only if the Workspace has no Project rows at all, **including soft-deleted ones** (`is_deleted = true`); otherwise it is a no-op. A deleted Atlas therefore stays deleted on return (Q5); only **Reset demo** (DM-16) restores it.
- **DM-8** Each visitor's Workspace is isolated: no visitor can read or change another's data. Shared personas don't change this.

### Seeded content
- **DM-9** After setup the Workspace contains exactly one Project, the fixture's **Atlas Mobile Launch**, with all its Sections, Tasks (incl. Subtasks), Assignees, Dependencies and curated Task History / assignee events. The other fixture Projects (Website Redesign, Internal Operations) and their data are **not** seeded. The visitor is mapped onto the fixture's own user, so My Tasks is populated (CS story 12). The Workspace is renamed from the default "My Workspace" to the fixture's Workspace name, "Northstar Product Studio" (Q11).
- **DM-10** Dates are relative to setup time (§5.4 step 1): history and created timestamps are in the past, later Start/Due Dates stay in the future, and Overdue, Health and Insights look current on any day.
- **DM-11** Insights and Workflow Signals come from the **real** Insight pipeline on the seeded data; fixture `projectInsights` are never inserted. Reading Insights recomputes them when missing, ≥ 15 minutes old, or older than the latest Task change (§5.9, IC-7), so the visitor's edits show up in them.
- **DM-12** Five personas are Workspace Members of every Demo Workspace, with mixed Workspace Roles: the four fixture personas (all Atlas Project Members and Assignees) plus a **fifth persona** with no Project Role, assignments or history, so the visitor has someone to add to Atlas (§5.4).

### Using the demo
- **DM-13** All normal features work unchanged through the normal API: CRUD on Projects, Sections, Tasks, Subtasks, Dependencies, Assignees; Status, Priority, dates; Date Conflicts; Health; Insights; My Tasks; managing persona Project membership and Roles.
- **DM-14** Changes persist across reloads and later visits in the same browser until expiry (session stored in localStorage).
- **DM-15** Every `/app` page shows, while the session is anonymous, a slim banner: "Demo workspace · your changes are private and deleted after 7 days · [Reset demo]". **Create account** is added by Authentication (Q1).

### Reset
- **DM-16** **Reset demo** first asks for confirmation (§5.6); on confirm it calls `POST /api/demo/workspace/reset` (purge, then seed) and shows the new Main Project. Cancel changes nothing.

### Expiry, cleanup and limits
- **DM-17** A daily pg_cron job deletes anonymous users whose `auth.users.created_at` is more than 7 days old, with all their data. Deletion therefore lands between day 7 and day 8. Reset does not extend the lifetime.
- **DM-18** Purging never touches non-anonymous users, their Workspaces, or persona `app_user` rows.
- **DM-19** Supabase's per-IP anonymous sign-in limit stays at its default. No other abuse limits (Q8).

### Security (Identity Foundation)
- **DM-20** Every `/api/*` request except `/health` needs a valid Supabase access token (`Authorization: Bearer`). Missing, forged or expired token → 401. `X-User-Id` alone → 401.
- **DM-21** Direct database access with the public anon key returns nothing. Release blocker: the lockdown must be live no later than the frontend anon key (met: applied 2026-12-04, §5.7).
- **DM-22** Demo Mode never sends email to any address (DD R7). Persona emails use `@example.invalid`.

### Removal
- **DM-23** Delete the old demo: `services/demoDataService.ts`, `middleware/demoMode.ts`, the global `isDemoMode` type, all `isDemoMode` branches in `routes/*.ts`, `demo/demoConfig.ts`, `computeDemoProjectInsights` / `loadDemoProjectAnalyticsSnapshot` and other demo-only helpers (in `insightsService`, `projectAnalyticsDataService`, `workflowMetricsService`, `metricsExtractorService`), and `VITE_DEMO_MODE`, `VITE_USER_ID` and the hard-coded `DEMO_USER_ID` in `frontend/src/lib/api-client.ts`. `demo/demoData.ts` stays as seed input.

## 5. Design

### 5.1 Identity Foundation

```
Browser ── supabase-js (anon/publishable key) ── Supabase Auth (anonymous sign-in)
   │  Authorization: Bearer <access JWT>
   ▼
Express requireUser: supabase.auth.getClaims(jwt) → req.userId = sub, req.isAnonymous = (is_anonymous === true)
   │  service-role client; all authorization stays in accessService / membershipService
   ▼
Postgres: RLS enabled, NO policies → anon/authenticated roles get nothing
```

**Backend**
- `requireUser` (`middleware/auth.ts`) verifies the Bearer token with `getClaims`, locally via JWKS (asymmetric keys; no per-request network call). Failure → 401. The `X-User-Id` path and its `app_user` lookup are removed.
- `getUserId(req)` keeps its signature (no service changes). New sibling `isAnonymous(req): boolean` is **the only way code learns a caller is anonymous**. Services never read the request: a route needing anonymity-dependent behaviour passes a plain parameter (e.g. `audit`, §5.8).
- `/health` stays mounted before `requireUser`. New routers mount after it unless explicitly token-free (Invitations will add two).

**Database** (both applied 2026-12-04)
- `handle_new_user()` supports anonymous users: `app_user.email` is nullable, and `name` = `raw_user_meta_data->>'name'` → email local part → `'Guest'`, with empty strings treated as null so anonymous users never collide on the unique `email`. The full chain is done now so Authentication needn't touch the trigger again (Q6). The trigger still creates "My Workspace" and the Owner's Admin membership.
- Lockdown: every `allow all for demo` policy and the unused `project members can access …` policies dropped; RLS enabled with no policies; `pg_policies` for `public` is empty. Safe to apply before the frontend has the anon key, because the backend uses the service-role key and the frontend has no Supabase client yet.

**Frontend**
- Add `@supabase/supabase-js`, `src/lib/supabase.ts`, and an `AuthProvider` holding the session from `onAuthStateChange`. `useSession()` exposes `{ session, isAnonymous }`.
- The `api-client.ts` interceptor attaches `Authorization: Bearer ${session.access_token}`. On 401 the client signs out; `signOut()` returns to `/`.
- **Error message fix (one line):** `handleApiError` in `api-client.ts` reads only `data.message`, but `errorHandler.ts` sends `{ error: "…" }` for every `AppError`, so the UI shows axios's generic "Request failed with status code 4xx". Read `data.message ?? data.error`. Backend responses unchanged.

**Supabase project config:** anonymous sign-ins enabled; asymmetric JWT signing keys (otherwise `getClaims` makes a network call per request); `pg_cron` installed. SMTP and email confirmation are **not** needed. Status: §5.7.

### 5.2 Routing

`react-router` (installed, unused) is added at the **top level only**. `SidebarLayout` keeps its state-based navigation under `/app`; its one change is accepting an optional initial Project ID from router state, used once as the initial selection.

| Route | Access | Introduced by |
|---|---|---|
| `/` | Public (LandingPage) | Demo Mode |
| `/app/*` | Session required (`RequireSession` → `/`) | Demo Mode |
| `*` | Redirect to `/` | Demo Mode |
| `/login`, `/signup` (+ `RedirectIfSignedIn`) | Public | Authentication |
| `/invite/:token` | Public | Invitations |

The static host needs an SPA fallback rewrite (e.g. `vercel.json`) so `/app` loads on refresh.

### 5.3 Demo API

Both endpoints sit behind `requireUser` and **require `isAnonymous(req)`** (else 403). They act on the Workspace the caller owns; an anonymous user owns exactly one (`one_workspace_per_user`).

| Method | Path | Behaviour | Success |
|---|---|---|---|
| POST | `/api/demo/workspace` | Seeds only if the Workspace has no Project rows, incl. soft-deleted (DM-7); otherwise no-op. `projectId` = Atlas; if Atlas is deleted, the oldest remaining non-deleted Project; if none, `null` (frontend opens the `/app` default). | 200 `{ workspaceId, projectId }` |
| POST | `/api/demo/workspace/reset` | `purge_workspace_data(ws)`, then seed. | 200 `{ workspaceId, projectId }` (response shape not in the sources; needed because reset issues new IDs) |

Errors: 401 invalid token · 403 caller not anonymous · 500 seeding failed (data already purged; safe to retry).

### 5.4 Demo seed service

New deep module `backend/src/services/demoSeedService.ts` replaces `demoDataService.ts`. Interface (CS): `seedDemoWorkspace(userId, workspaceId, now)` and `resetDemoWorkspace(userId, workspaceId, now)`; `now` is injected for deterministic tests. Route handlers stay thin.

**Fixture access:** the fixture file currently exports only a shared mutable instance (`getDemoData()`). It must instead expose a pure factory returning a fresh copy, and take over the `DEMO_USER_ID` constant from the deleted `demoConfig.ts`. Fixture *content* is unchanged; Atlas-only selection happens in the seed service.

**Algorithm**
1. **Build in memory** from a fresh fixture copy:
   - **Select Atlas only:** the Atlas Project plus only its Project Members, Sections, Tasks, Assignees, Dependencies, and Task History / assignee events whose Task is in Atlas.
   - **ID remap:** every fixture ID → fresh `randomUUID()`, applied consistently to every foreign key (`project_id`, `section_id`, `parent_task_id`, dependency ends, history `task_id`, …).
   - **User remap:** fixture demo user → caller (`created_by`, `updated_by`, `actor_id`, assignees, Project Admin rows). Persona IDs are **kept** (global rows).
   - **Skip** fixture `workspaces` (only its `name` is used, step 2), the demo user's `workspaceMembers`, `appUsers`, `projectInsights`. The caller's Workspace, `app_user` and Owner membership come from `handle_new_user`.
   - **Time shift** (Q2): add `offset = floor((now − FIXTURE_ANCHOR) / 7 days) × 7 days` to every timestamp and date (history, created/updated, Start/Due Dates).
     - `FIXTURE_ANCHOR = 2026-09-25T09:00:00Z` (a Friday), a fixed constant: the latest Atlas *event* (creation or history), not the latest date, so Due Dates after it stay in the future.
     - **Whole weeks** preserve each timestamp's weekday and time of day, so every Working-Hours duration (Mon–Fri 09:00–17:00 UTC) and every Insight is exactly as authored, whatever day the visitor arrives.
     - **Rounding down** keeps every event ≤ now; the latest event lands 0–7 days before setup.
     - **No snapping:** fixture timestamps already on weekends stay there and count 0 Working Hours, as authored.
     - Adding a fixture event after the anchor requires moving the anchor; the "≤ now" test (§10) catches it.
2. **Upsert persona Workspace memberships** with their seeded Roles (so reset also reverts Role changes), and **rename the Workspace** (Q11): one Supabase `.update({ name })` on `workspace` where `id = ws`, with the name read from the fresh fixture copy's `workspaces[0].name` (never hard-coded). This runs on every seed, so reset also overwrites any rename by the visitor. `handle_new_user` is unchanged and still names every new Workspace "My Workspace".
3. **Insert in FK order:** Projects → Project Members (caller = Admin) → Sections → Tasks (parents before Subtasks) → Assignees → Dependencies. Every row keeps its fixture `position` (`set_task_position` / `set_section_position` fill it only when null).
4. **Replace history:** delete the rows the insert triggers generated for the seeded Tasks (stamped `now()`), then insert the fixture's curated, time-shifted history. **Triggers are not disabled** (that takes table locks). Live-verified trigger side effects (Q9):
   - `task_history_trigger`: Task insert/update → `task_history`.
   - `task_assignee_change_trigger`: Assignee insert/delete → `assignee_event` (`actor_id` = the Task's `updated_by`).
   - Nothing else writes rows. `cryptographic_audit_log` is written by `taskService`, not a trigger, so seed inserts produce no audit rows (nor do the visitor's edits, §5.8). There is no `workflow_event` table (it was renamed `assignee_event`).
5. **No Insight computation** (Q7). `project_insights` stays empty; the first `GET` of the Project's Insights computes them with the real `computeProjectInsights` (§5.9). Seeding is therefore faster and can't fail on Insights.
6. **On failure in steps 2–4:** `purge_workspace_data(ws)` and return 500; the client retries (DM-6). Transactional single-RPC seeding is deferred (§12).

**Concurrency:** two simultaneous setup calls (two tabs, or a retry while the first runs) could both see "no Projects" and seed twice. Requirement: **at most one seed per Workspace at a time**; setup and reset take the same per-Workspace lock. Mechanism is an implementation choice, e.g. a transaction-scoped advisory lock keyed on the Workspace ID, or check-then-insert under a lock.

**Personas:** a migration upserted five persona `app_user` rows (applied, §5.7). Workspace Roles are applied by the seed service (step 2), not the migration.

| ID | Name | `job_role_id` | Email | Workspace Role | Atlas Project Role |
|---|---|---|---|---|---|
| `22222222-…-222222222222` | Priya Nair | `frontend_engineer` | `priya.nair@example.invalid` | admin | editor (fixture) |
| `33333333-…-333333333333` | Mateo Silva | `backend_engineer` | `mateo.silva@example.invalid` | editor | editor (fixture) |
| `44444444-…-444444444444` | Jordan Lee | `qa_engineer` | `jordan.lee@example.invalid` | editor | editor (fixture) |
| `55555555-…-555555555555` | Lina Patel | `designer` | `lina.patel@example.invalid` | editor | editor (fixture) |
| `66666666-…-666666666666` | Noah Kim | `marketing_manager` | `noah.kim@example.invalid` | viewer | none |

- Visitor (Owner/Admin) + one more Admin + three Editors + one Viewer covers every Workspace Role. Noah, a Workspace Viewer who can still be added to Atlas as an Editor, demonstrates that Workspace and Project Roles are independent (Glossary).
- Noah never appears in fixture Tasks, assignments or history.
- `app_user` has no FK to `auth.users`, so personas need no auth accounts.
- Personas are only ever Members; nobody views their My Tasks (which would aggregate across all Demo Workspaces).
- **Live DB note (2026-12-04):** IDs `1111…`–`5555…` pre-existed as dev data with other names (Aarav Mehta, Sara Iyer, Rohan Das, Meera Nair, "New member") and `@demo.com` emails, a real registered domain that violates DM-22. The upsert overwrote `2222…`–`5555…`; these are also Members of the dev Workspace "Backend Test WS", so their names changed there too. `1111…` (the old demo user) is untouched.

### 5.5 Purge and expiry (database functions; applied 2026-12-04)

- **`purge_workspace_data(ws uuid)`** deletes everything under the Workspace's Projects, **incl. soft-deleted ones**, in this order (corrected against live FKs and triggers; DD's list named a non-existent `workflow_event` table and missed two trigger side effects):
  1. `task_dependencies` touching those Tasks (FK has no cascade).
  2. `task_assignees`, before step 3, because their delete trigger writes `assignee_removed` events.
  3. `assignee_event` for those Tasks/Projects (FKs have no cascade).
  4. `cryptographic_audit_log` rows for those Tasks' history, then `task_history`. Demo Workspaces have no audit rows (§5.8), so the audit delete normally removes nothing; it stays as a safety net (no DB change).
  5. `task` (cascades comments; `parent_task_id` set null).
  6. `task_history` again: `task_delete_trigger` writes a `deleted` row per hard-deleted Task, and `task_history.task_id` has no FK, so these would otherwise be orphaned.
  7. `project_insights`, `section`, `project` (cascades `project_members`).

  **Keeps** the `workspace` row (incl. `name`; the seed sets it again, §5.4 step 2) and `workspace_members`. Never cuts the global audit hash chain (§5.8).
- **`purge_expired_demo_users(p_max_age interval default '7 days') returns integer`**: for each `auth.users` row with `is_anonymous = true` and `created_at < now() − p_max_age`, purges the Workspace that user owns, deletes that `workspace` (cascading `workspace_members`), then the user's remaining `workspace_members`, `app_user` and `auth.users` rows. Returns the number of users removed. Each user runs in its own sub-block: a failure raises a warning and skips that user. Tests can pass a short `p_max_age` instead of backdating `created_at`.
- Both functions are `security definer`, with **`execute` revoked from `public`, `anon`, `authenticated` and granted only to `service_role`**, so the public API can never call them. The backend calls `purge_workspace_data` via RPC with the service role.
- pg_cron job `purge-expired-demo-users`, daily at 03:17 UTC: `select public.purge_expired_demo_users()`.

### 5.6 Frontend demo flows

- **`startDemo()`** (`lib/demo.ts`): reuse an existing anonymous session if there is one (so Retry doesn't create another user), else `signInAnonymously()`; then `POST /api/demo/workspace`; then navigate to `/app` with `{ projectId }` in router state. States: idle → working (clicks ignored) → done | error (Retry).
- **Continue your demo** only navigates to `/app`; it does not call setup (Q5).
- **`DemoBanner`**, rendered in the `/app` shell when `useSession().isAnonymous`:
  - **Reset demo** (Q10): the button only opens a confirm dialog; nothing is reset until the visitor confirms.
    - **Component:** reuse `SidebarConfirmDialog` from `components/sidebar/SidebarDialog.tsx` as is (no rename, move or new dependency). It already provides Escape / click-outside to cancel, a locked state while submitting, and an inline error. Don't use `window.confirm`.
    - **State in `DemoBanner`:** `confirmOpen`, `isResetting`, `resetError`.
    - **Props:**
      - `title`: `Reset demo?`
      - `message`: `This deletes all your changes and restores the original sample data. This can't be undone. Your demo is still deleted 7 days after you started.`
      - `confirmLabel`: `Reset`
      - `isSubmitting`: `isResetting` · `error`: `resetError`
      - `onCancel`: close the dialog and clear `resetError`; do nothing while `isResetting` (the component blocks click-outside while submitting, but its Escape handler still calls `onCancel`).
    - **`onConfirm`:** set `isResetting`; call `POST /api/demo/workspace/reset`. On success: clear the React Query cache, select the returned `projectId`, close the dialog. On failure: keep the dialog open with the error, so pressing **Reset** again retries (the data is already purged and retrying is safe, §5.3).
  - **Create account:** not rendered until Authentication ships (Q1); then it signs out and goes to `/signup` (DD MVP behaviour).
- **Workspace name in the Project overview breadcrumb (small fix):** `ProjectOverviewHeader` renders `workspaceName / Projects / <Project>`, but `ProjectOverviewPage.buildRawData` always passes `EMPTY_PROJECT_META` (`workspaceName: ""`), so the breadcrumb starts empty. Fix in `ProjectOverviewPage.tsx` only: read the existing workspaces query (`useQuery({ queryKey: queryKeys.workspaces(), queryFn: getWorkspaces })`, the same key `HomePage` and the sidebar use, so it's served from cache) and add `workspaceName: workspacesQuery.data?.[0]?.name ?? data.workspaceName` to `headerData`, next to the existing `projectName` / `description` overrides. No backend change. Benefits every user; for the demo it shows "Northstar Product Studio" (Q11).

### 5.7 Migrations and config (this release)

**Applied manually in the Supabase SQL editor on 2026-12-04; verified by a read-only check:**

| # | Change | Verified state |
|---|---|---|
| 1 | `app_user.email` nullable; `handle_new_user` name chain (§5.1) | `email` nullable; trigger has the `'Guest'` fallback |
| 2 | RLS lockdown (§5.1) | 0 policies in `public` |
| 3 | Five personas (§5.4) | 5 `@example.invalid` rows |
| 4 | `purge_workspace_data` (§5.5) | exists; `service_role` only |
| 5 | `purge_expired_demo_users` (§5.5) | exists; `service_role` only |
| 6 | `pg_cron` + daily job (§5.5) | v1.6.4; job active, `17 3 * * *` |
| 7 | Project-Admin backfill (`20261202120000_project_creator_admin_backfill.sql`) | every active Project has an Admin |

**Still to do:**
- **Baseline pull:** run `supabase db pull` before writing any new migration, because the hand-applied changes above aren't in `supabase/migrations/`. The §10 harness's local Supabase stack is built only from that folder, so without the pull it lacks #1, #2, #4 and #5 (anonymous sign-in would fail, C4). From now on, schema changes go through migrations; direct SQL access to the live database is for read-only verification only.
  - **Repair history first:** the remote migration history lists only the two `20260625…_remote_schema` migrations; `20261202120000_project_creator_admin_backfill.sql` exists locally but isn't recorded as applied. Run `supabase migration repair --status applied 20261202120000` before pulling, so the pull neither conflicts with nor duplicates it.
  - **Data the pull doesn't capture:** `db pull` copies schema only. The five persona `app_user` rows (#3) and the `purge-expired-demo-users` row in `cron.job` (#6) must go into a data migration or `supabase/seed.sql` (doesn't exist yet) so the local stack has them. The `pg_cron` extension itself is captured. The backfill (#7) is also data but needs no local equivalent.
- **Dashboard settings** (not verifiable via SQL; confirm before frontend work): anonymous sign-ins enabled; asymmetric JWT signing keys active.

New dependency: `@supabase/supabase-js` (frontend).

### 5.8 Audit log in Demo Workspaces (Q12)

**Problem (C7):** `auditService` keeps **one global hash chain**: each `cryptographic_audit_log` row stores the previous row's hash (`getLastAuditHash()` = newest row in the whole table), and `verifyAuditChain()` walks every row from the genesis hash. Purging (reset, failed setup, expiry; §5.5 step 4) would delete rows from the middle of the chain, and verification would then report "broken" for every Workspace, permanently. Before Demo Mode nothing deleted audit rows.

**Rule:** **anonymous callers' Task changes are not sealed into the audit log.** Task History is still written (DB trigger), so History, Health and Insights in the sandbox are unaffected. Demo Workspaces therefore never own audit rows, and purging them never touches the chain.

Rationale: the audit log proves *real* history wasn't altered; sandbox data is fictional and scheduled for deletion, so sealing it protects nothing. No UI displays the audit log (`/api/history/audit*` are wrapped in `frontend/src/api/history.ts` but unused).

**Detection** uses the caller (`isAnonymous(req)`, a JWT claim; no DB query), whereas purge uses the Workspace owner (§5.5). They agree because an anonymous user owns exactly one Workspace and can't be invited elsewhere (Invitations returns 403). If an Admin directly adds a Demo Visitor as a Member of a registered user's Workspace, the visitor's edits there go unsealed; accepted as harmless.

**Code change:**
- `backend/src/services/taskService.ts`: every function that calls `taskHistoryEntry` (currently around lines 160, 551, 592, 646) calls it only when `audit` is true. `createTask` gets `audit?: boolean` in `CreateTaskInput`; `createSubtask` (which calls `createTask`) takes and forwards it; the update, status-update and delete functions take an optional trailing `audit = true`. Defaulting to `true` keeps every existing caller's behaviour.
- `backend/src/routes/tasks.ts`: the five call sites (`createTask`, `createSubtask`, `updateTask`, `deleteTask`, `updateTaskStatus`) pass `audit: !isAnonymous(req)`.
- Any other existing or future write path that calls `taskHistoryEntry` must follow the same rule.
- **Unchanged:** `auditService.ts`, the `/audit` routes, both purge functions, schema, frontend. No migration.

### 5.9 Insight freshness: compute on read (Q7)

**Problem (C10):** DD §6.2 assumes "the page's existing 15-minute cache/compute path" recomputes Insights. No such path exists:
- The overview reads Insights only via `fetchProjectOverviewSecondary` → `GET /api/insights/projects/:id` → `getProjectInsights()`, which returns stored `project_insights` rows as they are.
- `POST /api/insights/projects/:id/compute` is wrapped in `frontend/src/api/insights.ts` but no component calls it.
- `INSIGHT_CACHE_MINUTES = 15` and `isFresh()` in `insightsService.ts` are unused.

So Insights are computed only when someone calls `/compute` by hand; real Projects never get Insights at all. For the demo, a failed seed-time compute would leave Atlas without Insights until Reset, and even a successful one would freeze them at seed time, so the visitor's edits would never show up (contradicting DM-11).

**Rule:** **reading Insights recomputes them when missing or stale.** `GET /api/insights/projects/:id` returns the stored rows if the newest is under 15 minutes old; otherwise (no rows, or older) it runs `computeProjectInsights` and returns that result. Seeding computes no Insights; the first overview load does. **IC-7 adds:** it also recomputes when the Project has a `task_history` or `assignee_event` row newer than the stored `computed_at`.

**Code change:**
- `backend/src/services/insightsService.ts`: `getProjectInsights(projectId, userId)` reads the rows as today (newest first); if there are none or `!isFresh(rows[0].computed_at)`, it returns `computeProjectInsights(projectId, userId)`; otherwise it returns the labelled rows as today. Reuses the existing `INSIGHT_CACHE_MINUTES` / `isFresh`.
- `backend/src/routes/insights.ts`: the GET handler (its only caller) passes `userId`. Access stays `viewer`, the level `POST /compute` already allows.
- `demoSeedService`: no Insight step (§5.4 step 5).
- **Unchanged:** `POST /compute` (kept as a manual force-refresh), the pipeline, frontend, schema. No migration.

**Accepted trade-offs:**
- Changes that write neither a `task_history` nor an `assignee_event` row (such as adding or removing a Dependency) show up only once the stored Insights are ≥ 15 minutes old (IC-7).
- A Project for which the pipeline flags nothing stores zero rows, so it recomputes on every load (softened by the frontend's 2-minute React Query cache). Atlas always yields Insights. Revisit only if this proves slow.
- Two simultaneous loads on stale data can both recompute; the delete-then-insert in `replaceProjectInsights` may then briefly leave duplicate rows until the next recompute. The same race already exists on `POST /compute`.
- If a compute fails on read, only the Insights request errors (500); the overview's core data is unaffected and the next load retries.

## 6. Edge cases and failure scenarios

| # | Scenario | Expected behaviour |
|---|---|---|
| 1 | Double click on Try the demo | Ignored while working (DM-6). |
| 2 | Two tabs start setup at once | Same session → same Workspace; the per-Workspace lock allows one seed; both get the same IDs (§5.4). |
| 3 | Anonymous sign-in rejected (Supabase per-IP limit) | Error state with Retry; no session created. |
| 4 | Sign-in succeeds, setup fails (500) | Data purged server-side; Retry reuses the session and calls setup again (§5.6). |
| 5 | Backend asleep | The landing health ping (DM-3) shortens the wait; the working state shows meanwhile. |
| 6 | Return in the same browser within 7 days | Continue your demo; same Workspace and edits. |
| 7 | localStorage cleared / other browser | New anonymous user and Workspace; the old one is purged on expiry. |
| 8 | Return after purge | Session refresh fails or the API returns 401 → signed out → landing shows Try the demo. A still-valid access token for a deleted user may pass `getClaims`; services must then return 4xx (no Workspace membership), not 500. Covered in §10. |
| 9 | Visitor deletes Atlas (or every Project), then returns | Atlas stays deleted (DM-7); normal empty state or their remaining Projects. Only Reset restores it. |
| 10 | Visitor deletes or edits the Main Project, then resets | Everything recreated with new IDs; frontend switches to the returned `projectId`. |
| 11 | Reset while another tab is open | That tab's cached IDs go stale → 404s. Acceptable; reload fixes it. |
| 12 | Non-anonymous caller hits `/api/demo/*` (possible once Authentication ships) | 403; their Workspace is never seeded or purged. |
| 13 | Visitor changes a persona's Project Role or removes a persona from a Project | Works via the existing Project-member API (visitor is Project Admin). Removal also removes that persona's Assignee rows in the Project. Changes are local to this Workspace; reset restores them. |
| 14 | Purge runs while the visitor is active (day 7–8) | Data disappears; next request fails → handled as #8. The banner states the 7-day limit. |
| 15 | Same browser later signs up (after Authentication ships) | Sign-up first signs out of the demo; demo data is abandoned and purged on expiry (upgrade deferred). |
| 16 | Visitor edits Tasks, then resets (or the Workspace expires) | No audit rows were written for those edits (§5.8); `GET /api/history/audit` stays `valid: true` for everyone. |
| 17 | Anonymous user added directly as a Member of a real Workspace | Their edits there are recorded in Task History but not sealed into the audit log (§5.8); accepted. |
| 18 | Insight compute fails when the overview loads | Only the Insights request returns 500; the rest of the overview shows; the next load retries (§5.9). Seeding is unaffected. |
| 19 | Visitor edits Tasks, then reopens the overview | Insights reflect the edits on the next read (§5.9, IC-7). |
| 20 | Reset | Purge deletes `project_insights`; the new Atlas has none, so the next overview load computes them. |
| 21 | Reset demo clicked by accident | Confirm dialog opens; Cancel, Escape or a click outside closes it and nothing changes. |
| 22 | Reset fails (500) | Data already purged. The dialog stays open with the error; pressing Reset again retries. If the visitor cancels instead, the Workspace stays empty until they press Reset demo again. |

## 7. Integration contract for later features

How each later feature plugs in **without changing Demo Mode code**:

| Integration point | State after Demo Mode | Authentication adds | Invitations / Membership adds |
|---|---|---|---|
| `requireUser`, `getUserId`, `isAnonymous` | JWT-verified; anonymous and registered users' tokens accepted | Nothing (registered users have non-anonymous tokens) | `isAnonymous` → 403 on invite create/accept |
| `AuthProvider` / `useSession` | Session + `isAnonymous`; anonymous sign-in, sign-out | `signUp` / `signIn` with email + password | — |
| Router | `/`, `/app/*`, fallback, `RequireSession` | `/login`, `/signup`, `RedirectIfSignedIn` (real session on `/` → `/app`); "or try the demo" link calling `startDemo()` | `/invite/:token` (anonymous session treated as signed out: "Leave the demo to accept") |
| Landing page | Try / Continue the demo only | Sign up / Sign in; from an anonymous session, they sign out first | — |
| Demo banner | Reset demo | Create account (sign out → `/signup`) | — |
| `handle_new_user` | Full name chain; Workspace creation | Passes `options.data.name` at sign-up | — |
| Personas | Workspace Members with mixed Roles; one without a Project Role | — | Members page and Project Members dialog make them manageable in the UI; Workspace Role enforcement treats the anonymous Owner as Admin; Invite button disabled with tooltip "Create an account to invite teammates" when `isAnonymous` |
| Anonymous detection in data | "Workspace owner is anonymous" (purge) | A future upgrade (deferred) flips `is_anonymous`, exempting the Workspace from purge with no Demo Mode change | — |
| Audit log sealing | Skipped for anonymous callers (§5.8); registered users unchanged | Nothing (registered users are sealed by default) | — (a future anonymous→permanent upgrade seals edits from then on; earlier Demo Workspace history stays unsealed) |
| Insight freshness | `GET` Insights recomputes when missing, ≥ 15 min old, or older than the latest Task change (§5.9, IC-7), for every Project, demo or real | Nothing | — |
| RLS | Locked down, no policies | — | `workspace_invitation` created with RLS on, no policies |
| Test harness | HTTP-seam harness on a local Supabase stack; helpers for anonymous and admin-created users | Email/password user helpers | Mailpit / Copy-link helpers |

**Invariants:** demo endpoints stay anonymous-only; the Express backend stays the only authorization layer; nothing sends email to a persona or from a Demo Workspace.

## 8. Conflicts found in the sources

| # | Conflict | Resolution |
|---|---|---|
| C1 | Source phases put Authentication before Demo; the owner wants Demo first. | Phases are provisional (DD §8, CS). The anonymous-auth subset and the lockdown move into Demo Mode as the Identity Foundation (§3). |
| C2 | "Reuse fixtures as-is" vs "personas with **mixed** Roles, one with **no Project Role**" (DD §6.2). Fixtures give every persona Workspace Role `editor`, and with Atlas-only seeding all four are Atlas Assignees, who must be Project Members (`check_task_assignee_project`). | Q3: a fifth persona with no Project Role; fixture Tasks untouched; mixed Workspace Roles set by the seed service (§5.4). |
| C3 | Test "seeded timestamps ≤ now" (DD §10) vs plausible Start/Due Dates (CS story 6) and Overdue's purpose: anchoring on the latest of *all* fixture dates leaves no Due Date in the future. | Q2: anchor on the latest *event*, so later Due Dates stay in the future; the test checks only history/created timestamps ≤ now (§5.4). |
| C4 | Committed migrations have `app_user.name/email NOT NULL` and a trigger that sets no name; DD §2 says live `email` is nullable. | Live check: both were `NOT NULL` (DD §2 wrong), so anonymous sign-in failed. Fixed 2026-12-04 (§5.1, §5.7 #1). |
| C5 | Persona names: DD's example "Priya Shah" vs fixture "Priya Nair" (DD says "names like"). | Fixture names; `@example.invalid` emails (§5.4). |
| C6 | DD §6.2 seeds "the caller's workspace", which `handle_new_user` names "My Workspace"; the fixture Workspace is "Northstar Product Studio". | Q11: the seed renames the Workspace to the fixture name (§5.4 step 2). |
| C7 | DD §6.2's purge deletes `cryptographic_audit_log` rows, but the audit log is one global hash chain, so any purge breaks `verifyAuditChain` for everyone. | Q12: anonymous callers' edits aren't sealed, so purge never cuts the chain (§5.8). |
| C8 | DD §6.2 says the 4 persona IDs "already in `app_user`" can be reused; live they held dev names and real-domain `@demo.com` emails. | Overwritten (§5.4, Live DB note). |
| C9 | DD §6.2 calls pg_cron "available"; live it was not installed. | Installed 2026-12-04 (§5.7). |
| C10 | DD §6.2 / §9 rely on an existing 15-minute Insight cache path; in code it is unused and `GET` only reads stored rows. | Q7: `GET` recomputes when missing or stale; seeding computes none (§5.9). |

## 9. Owner decisions

All resolved 2026-12-04; none open. Each entry gives the decision, where it is specified, and the rejected alternatives.

1. **Sign up / Sign in before Authentication ships** → minimal landing with only Try / Continue the demo; Sign up, Sign in and Create account arrive with Authentication (DM-1, DM-15).
2. **Time-shift anchor and snapping** → anchor on the latest event; shift by whole weeks, rounded down; no snapping (§5.4 step 1). Rejected:
   - Anchor = the fixture's notional "now" (`computed_at = 2026-10-09T08:00Z`): its only advantage, matching the fixture Insight text, is moot because fixture Insights aren't inserted (DM-11).
   - The literal CS rule (latest fixture date incl. Due Dates): leaves 11 of 12 open Tasks overdue and none upcoming.
   - An exact (non-week) offset: shifts weekdays, distorting Working-Hours durations and Insights depending on the visit day.
3. **Persona Roles** → a fifth, Workspace-only persona (owner); its name, job role and all Workspace Roles as in §5.4 (delegated). Rejected:
   - Dropping the "persona without a Project Role" requirement: the visitor could only edit existing Roles.
   - Removing a persona from Atlas: strips their assignments and breaks Insights built on them (Lina's Focus Insight; Jordan's and Priya's Handoff history).
4. **Main Project** → Atlas only; fallback when deleted as in §5.3.
5. **What counts as "has no Projects"; does Continue call setup?** → any Project row counts, incl. soft-deleted (DM-7); Continue only navigates (§5.6).
6. **Trigger name chain now or with Authentication?** → now; applied 2026-12-04 (§5.1).
7. **Insight computation** → seeding computes none; `GET` recomputes when missing or stale, reusing the unused `isFresh`; `POST /compute` unchanged; trade-offs accepted as listed in §5.9. Rejected:
   - (A) Treat a compute failure as a seed failure (purge + 500): throws away valid data.
   - (B) Log and continue: relied on a recompute path that doesn't exist (C10), leaving Atlas without Insights.
   - Recompute after every Task write: more code and slower writes.
8. **Abuse limits** → none in Demo Mode: no demo rate limit, no Task/Project size caps. Supabase's default per-IP anonymous sign-in limit (DM-19) and the 7-day purge (DM-17) remain. Noted in DD/CS as a very low-priority optional future addition.
9. **Other insert-trigger side effects** → live-checked: only `task_history` and `assignee_event` (§5.4 step 4).
10. **Reset confirmation** → a Cancel / Reset dialog reusing `SidebarConfirmDialog`, with the wording in §5.6 (incl. that the 7-day clock doesn't restart); on failure the dialog stays open and Reset retries. Rejected:
    - No confirmation: an always-visible button that irreversibly wipes the visitor's work.
    - Type-to-confirm: overkill for sample data.
    - `window.confirm`: browser-native look; can't show progress or errors.
    - A new shadcn AlertDialog: new component and dependency for no gain.
11. **Workspace name** → every seed (setup and reset) renames the caller's Workspace to the fixture's name, read from the fixture, under the step-6 failure rule (§5.4 step 2); `handle_new_user` unchanged. Rejected:
    - Keeping "My Workspace": reads as an empty personal account on the recruiter's first screen.
    - "Demo Workspace" or "… (Demo)": the banner already says it's a demo.
    - Naming it in `handle_new_user`: a migration on a trigger registered users share, and demo knowledge in the database.
12. **Audit hash chain vs purge (C7)** → Demo Workspaces write no audit rows: `taskService` skips `taskHistoryEntry` when the route passes `audit: !isAnonymous(req)`; detection by caller, not Workspace owner; purge step 4 kept as a no-op safety net; the audit feature itself is unchanged and its future is out of scope (§5.8). Rejected:
    - (a) One chain per Project: needs a column, a migration and a chain/verify rewrite to protect data that's deleted anyway.
    - (b) Accept a reported break after every purge: makes the check meaningless.
    - (c) Never purge demo audit/history rows: they grow without bound, because the audit→history FK forces keeping both.

## 10. Testing

One seam: **the HTTP API**. Tests run `createApp()` over HTTP against a local Supabase stack, with real anonymous sign-ins and admin-created users, and assert only status codes, response bodies, and what later API calls return. Each test creates its own users. Purge functions are exercised through the endpoints plus a test-only call to the expiry function. This is the repo's first real harness; the existing `backend/src/test` files are unrunnable scripts.

| Area | Tests |
|---|---|
| Auth foundation (DM-20) | No token / forged / expired → 401; valid anonymous token → 200; `X-User-Id` only → 401. |
| Lockdown (DM-21) | Anon-key-only REST request returns no rows. |
| Setup (DM-5, 7) | Returns IDs; a second call is a no-op returning the same IDs; concurrent setup calls seed once. |
| Seeded content (DM-9, 10, 11) | Exactly Atlas's content (1 Project, 3 Sections, 36 Tasks, its Dependencies) and no Website Redesign / Internal Operations data; My Tasks non-empty; `GET /api/workspaces/:id` returns the fixture's Workspace name; history/created timestamps ≤ now, with the fixture's weekday and time of day; at least one open Due Date in the past and one in the future; Health populated; no `project_insights` rows right after setup, and the first `GET` Insights returns a non-empty list. |
| Isolation (DM-8) | Visitor B gets 403/404 on visitor A's Project, Task and Workspace. |
| Persistence and reset (DM-7, 14, 16) | CRUD visible on re-fetch; after Atlas is deleted, repeat setup doesn't re-create it; reset restores fixture counts (incl. a deleted Atlas), returns new IDs, reverts persona Role changes, and restores the fixture Workspace name after a `PATCH /api/workspaces/:id` rename. |
| Access (DM-12, 13; §5.3) | Non-anonymous caller → 403 on both endpoints; five personas are Workspace Members, the fifth with no Atlas Role; the visitor can add the fifth persona to Atlas with a Role and remove them. |
| Insight freshness (DM-11; §5.9) | A second `GET` within 15 min returns the same rows (same `computed_at`); after backdating the newest row's `computed_at` to ≥ 15 min, the next `GET` recomputes; a Task edit appears in the next `GET` without waiting (IC-7); `POST /compute` still works. |
| Audit log (§5.8) | Anonymous visitor creates, edits, changes Status of, and deletes Tasks → audit row count unchanged; then reset → `GET /api/history/audit` is `valid: true`. A non-anonymous user's Task edit adds exactly one audit row and the chain stays valid. |
| Expiry (DM-17, 18; edge case 8) | After `purge_expired_demo_users` with a short `p_max_age` (or backdated `created_at`): no rows for that Workspace remain reachable, personas remain, and a non-anonymous user's Workspace is intact. A still-valid token of a purged user gets 4xx, not 500. |

**Manual browser check** (not automated):
- Landing states; Try / Continue; working and error states.
- Banner; Reset demo's confirm dialog (Cancel changes nothing; Reset resets).
- Workspace name "Northstar Product Studio" on the Home header and in the Project overview breadcrumb.
- A backend error (e.g. a 403) shows its real message, not "Request failed with status code …".
- Two incognito windows are isolated.
- Refresh on `/app` works (SPA fallback).

## 11. Acceptance checklist

- [ ] Incognito → `/` → Try the demo → populated overview with Insights in ~2 s; CRUD persists across reload.
- [ ] A second incognito window gets a different Workspace with no cross-talk.
- [ ] Reset restores the fixture state.
- [x] `select * from pg_policies where schemaname = 'public'` is empty (2026-12-04).
- [ ] An anon-key REST request returns nothing.
- [ ] No `isDemoMode`, `x-demo-mode`, `X-User-Id`, `VITE_DEMO_MODE` or `demoDataService` remains.
- [x] The pg_cron job exists (2026-12-04).
- [ ] §10 tests pass.
- [ ] Docs: `docs/glossary.md` gains **Demo Workspace**; ADR-0002 "Demo via anonymous-auth Demo Workspaces; backend as the sole authorization layer"; `db_schema.md` refreshed; README gains a "Try the demo" link, a 60-second GIF and an architecture note.

## 12. Out of scope

- **Authentication:** email/password auth, `/login`, `/signup`, confirmation, SMTP or any email sending, password reset, OAuth.
- **Invitations / Membership:** Workspace Role enforcement, Workspace-membership UI (Members page, Project Members dialog), Invitation logic.
- **Deferred:** anonymous → permanent account upgrade (deferred in all sources) · CAPTCHA · full RLS policies · transactional single-RPC seeding · automated frontend tests · marketing site.

---

## Appendix: Demo Mode in plain language (for you)

**What's wrong now.** The current demo is a fake copy of the backend living in the server's memory. Everyone shares the same data, so one visitor can wreck it for the next. It vanishes whenever the server restarts, there's no reset button, and its dates are fixed in mid-2026, so "overdue" and the Insights look more wrong every day. And because it's a copy, it doesn't prove your real app works.

**The new idea.** When a recruiter clicks **Try the demo**, Supabase quietly gives them a temporary guest account with no email or password (an *anonymous user*). Your backend fills that guest's own Workspace with the sample data from `demoData.ts`, in the **real database**. From then on the recruiter uses the real app exactly like a normal user, and all the separate demo code is deleted.

**What the recruiter sees.**
1. A one-screen landing page: app name, a one-line pitch, three feature lines, a link to your source code, and one big **Try the demo — no sign-up** button. Sign up / Sign in aren't shown yet; they arrive with Authentication.
2. As the page loads, it silently pings the backend, so a sleeping free-tier server starts waking up before they click.
3. They click; the button says "Setting up your demo workspace…" and ignores extra clicks. If something fails, they get an error and a **Retry** button (which reuses the same guest instead of creating another).
4. About two seconds later they're on the Atlas Project overview, in a Workspace called "Northstar Product Studio"; the Insights panel fills in a moment later.
5. A slim banner on every page says it's a private demo deleted after 7 days, with a **Reset demo** button.
6. If they come back later in the same browser, the landing page says **Continue your demo** and takes them straight back to their own data.

**How the sample data is copied in.** The sample file has three Projects, but only **Atlas Mobile Launch** is copied: it's the richest one and carries all the sample Insights, so recruiters get one focused Project that still shows every feature. When copying it:
- every ID becomes a brand-new one, so any number of guests can each have their own copy;
- the sample "me" user becomes the guest, so My Tasks isn't empty and the guest is Atlas's Project Admin;
- every date moves forward by the same whole number of weeks, so the last bit of sample activity (Fri 25 Sep) lands within the past week. Fridays stay Fridays and 09:00 stays 09:00, so the working-hours maths and Insights come out exactly as written whichever day a recruiter visits. Some Tasks are overdue and others still upcoming, so the Project looks busy but realistic;
- the automatic history the database writes when rows are inserted is swapped for the sample's hand-written history, so Task History tells a realistic story;
- the Workspace is renamed from the default "My Workspace" to the sample's "Northstar Product Studio", so the first screen looks like a real team's Workspace;
- Insights aren't copied: your real Insight code calculates them the first time the overview asks (see "Keeping Insights current").

If two tabs start the demo at the same moment, a lock makes sure the data is copied in only once. If copying fails halfway, the half-copied data is wiped so a retry starts clean.

**Fake teammates.** Five made-up people exist once in the database and are added to every demo Workspace. Their emails end in `.invalid`, which can never receive mail, so nothing is ever sent to a real person.
- Priya Nair (Workspace Admin), Mateo Silva, Jordan Lee and Lina Patel (Workspace Editors) all work on Atlas and have Tasks assigned.
- Noah Kim (Workspace Viewer) is in the Workspace but not in Atlas, so a recruiter can try adding him to the Project with a Role. Adding a Workspace *Viewer* as a Project *Editor* also shows that Workspace and Project Roles are separate.
- Recruiters can change these people's Roles or remove them from Atlas (their Task assignments go with them). It only affects their own Workspace, and Reset puts everything back.
- These five reused IDs previously held old test people with `@demo.com` emails (a real domain). They were overwritten, so the names also changed in your "Backend Test WS" dev Workspace.

**Deleting is permanent (until Reset).** The sample data is copied in only once per Workspace. If a recruiter deletes Atlas, it stays deleted when they come back, and they land on whatever Project they have left (or the empty state). **Reset demo** is the only way to get it back. It first asks "Reset demo?", so a stray click does nothing; on confirm it wipes their data, copies the sample in fresh with new IDs, resets the teammates' Roles and puts back the sample Workspace name. If the reset fails, the dialog stays open and pressing Reset again retries. Reset does *not* restart the 7-day clock.

**Keeping Insights current.** Today, Insights are only calculated when someone calls a "compute" endpoint that nothing in the app calls, so they never update and the code's "15-minute refresh" is never used (this affects real Projects too). Now, whenever the overview asks for Insights, the backend returns the saved ones if they're under 15 minutes old and no Task has changed since, and otherwise recalculates them first. Copying the demo no longer calculates Insights, so it can't fail because of them. If a calculation fails, only the Insights panel shows an error, and the next visit tries again. A recruiter's Task edits show up the next time they open the overview.

**The audit log.** Every real Task change gets a "fingerprint" that also includes the previous change's fingerprint, forming one chain across the whole app; a checker walks the chain to prove nobody secretly altered history. Deleting a demo's entries from the middle would make the checker report "broken" for everyone. So guests' changes simply aren't fingerprinted: their Task History is still recorded (so History and Insights work), but nothing of theirs is in the chain, and wiping their sandbox can't break it. Fingerprinting throwaway sample data would protect nothing anyway.

**Keeping it tidy and safe.**
- A nightly job (03:17 UTC) deletes guest accounts older than 7 days and everything they own, so a guest disappears somewhere between day 7 and day 8. It never touches real users or the fake teammates. A guest who returns after that is signed out and sees Try the demo again.
- Supabase's own cap on guest sign-ups per IP (left at its default) limits how many guests one network can create. There are no other abuse limits.
- Demo Mode never sends any email.

**The part you must build first, even though it sounds like "auth".** The guest needs a real login token, so this work includes the basic login plumbing (the "Identity Foundation"):
- the frontend gets a Supabase client and sends the token with every request;
- the backend checks that token instead of trusting the old `X-User-Id` header (which let anyone pretend to be anyone), and learns from it whether the caller is a guest;
- because the Supabase public key will now be in the browser, the database rules that let anyone read and write every table had to be removed (already done);
- the app gets real URLs: `/` for the landing page and `/app` for the app itself (navigation inside the app is unchanged).

Email/password sign-up comes later and plugs into this same plumbing.

**Where things stand (4 Dec 2026).**
- *Done (database only):* guest accounts can be created (email optional, name falls back to "Guest"); the database is locked against direct access with the public key; the five fake teammates exist; the clean-up functions and nightly job are in place; every existing Project has a Project Admin.
- *Still to do before coding:* pull the live database schema into the migrations folder (the changes above were made by hand), and confirm two dashboard switches: guest sign-ins on, and the newer token-signing keys active.
- *Not started:* all app code.
- *Decisions waiting on you:* none (§9).

**What later features add without redoing this work.**
- **Authentication** adds Sign up / Sign in pages, email confirmation, and a "Create account" button in the demo banner.
- **Invitations** adds the Members page, a Project Members dialog and email invites, and disables inviting for guests (the backend already knows who's a guest via `isAnonymous`).

---

## Insight credibility upgrade (planned, 2026-12-08)

Status: agreed in a grilling session on 2026-12-08; **no tickets yet** (they will be numbered 24 onwards in `.scratch/demo-mode/`). Tickets 21–23 are set aside for now and are not prerequisites.
References: **IC-n** = requirement in this section. Terms follow `docs/glossary.md` (new terms: **Baseline**, **Attention Item**).

### Why

The demo is what recruiters see first, and its Insights are its weakest part:

- The seeded Atlas Project yields only **3 Insights**, two of them about the same Task ("Resolve payment-service integration").
- **Isolation Forest never runs in the demo.** Detection switches from the IQR rule to Isolation Forest at 15 rows with evidence; Atlas never gets there, so the most impressive part of the pipeline is invisible.
- A card shows a Narrative but nothing that proves it came from comparing real data, so it reads like a hard-coded alert.

Goal: with the fewest changes, make Insights plentiful, believable to everyday users, and visibly backed by real analysis for technical readers. Principle: **show the evidence in plain language on the card; keep the comparisons one click away and the method and math off screen.**

### Requirements

**IC-1 Richer demo history (data only).** Extend the Atlas fixture (`backend/src/demo/demoData.ts`) with Status changes, Handoffs and concurrent In Progress work so the seeded Project yields **8–12 Insights**: at least 2 of each kind (Waiting, Handoff, Focus), on at least 6 different Tasks, involving at least 3 different Personas. The Insights should tell one believable story (e.g. payments work is stuck, QA waits on it, one Persona is spread thin), not random noise. Update the curated-Insights test in `backend/test/demo.test.ts` to match.

**IC-2 Isolation Forest runs in the demo.** At least 15 Atlas Tasks have Idle evidence, so **Waiting Insights in the demo come from Isolation Forest**. A test asserts this, so a later fixture change can't silently switch the model off. Handoff and Focus may stay on the IQR rule (five Personas can never reach 15 Members).
- Isolation Forest is random (it shuffles rows and picks random splits), so a Task scoring near the 0.65 cutoff could be flagged on one load and not the next. Handle this **in the data, not the code**: design the fixture so flagged Tasks score clearly above the cutoff and normal ones clearly below. Tests assert with a margin ("at least these", counts within a range), never an exact list. Seeding the library's random number generator was first rejected as too invasive; **IC-10 replaces that decision.**

**IC-3 Show every Insight.** The Insights panel currently shows only the first 4 (`ProjectInsights.tsx`). Add a **"Show all (N)"** toggle.

**IC-4 Baseline comparison on every card.** Each card shows one line: the measure where the Insight stands out most, next to the Project's **Baseline** for it, e.g. *"Idle 46 h · typical here: 6 h"* or *"5 Tasks In Progress · typical: 2"*.
- Baseline = the **median** of that measure across the Project's Tasks (or Members, for Focus Insights). The median, not the mean, so the outliers being flagged don't drag it up.
- The measure shown (revised 2026-12-08, owner feedback): **Waiting** shows total Idle Time; **Handoff** shows the (longest) Unassigned Gap, or the Average Status Interval if there is no gap. Neither headlines a count, because the unusual thing is the time. **Focus** shows the count **furthest above its Baseline** (largest value ÷ Baseline).
- Durations read in **working days** of 8 Working Hours (hours below one day). A duration Baseline of 0 reads "None".
- The card face shows **no method name, score or cutoff**.

**IC-5 "See the evidence ▾".** Each card has a small, labelled text button **"See the evidence ▾"** (not an icon) that expands an inline panel on the card. Closed by default; uses `aria-expanded`; no hover-only content in the panel. The panel contains:
- **Comparison bars**: **at most two**, this Task (or Member) against the Baseline (owner decision, 2026-12-08). They are the first two, in this order, that are above their Baseline and don't read as the same words. Waiting: Idle Time, current idle period, idle periods. Handoff: longest Unassigned Gap, Handoffs, Average Status Interval, average Unassigned Gap. Focus: Tasks In Progress, Tasks Started. With none, the card has no button (ticket 36).
- **Status timeline** (Waiting and Handoff Insights): a thin strip coloured by Status from Task History, so the Idle stretch is visible (e.g. a long red Blocked segment). It sits **on the card, above the button**, not in the panel (owner decision, 2026-12-08), with only its two dates and a colour key. Unassigned Gaps are striped on the strip. Durations show on hover and are always given to screen readers.
- For Focus Insights, the panel also lists the Member's In Progress Tasks.
- **No method, score or cutoff.** The panel never says how the Insight was found (owner decision, 2026-12-08). Avoid "anomaly" in user-facing text (glossary).
- Backend, **minimal ML change**: the detection algorithm (IQR and Isolation Forest) is not changed. `anomalyDetectionService` only adds two fields to each result, the method used and the sample size. The Baselines (medians) are computed in `insightsService`, where Insights are stored, from the already-extracted metrics. All three are stored in the Insight's `metrics` JSON.

**IC-6 "Holds up N Tasks".** Waiting and Handoff cards show how many unfinished Tasks depend on the flagged Task, directly or through a chain of Dependencies (e.g. *"Holds up 3 Tasks"*; hidden when 0). Insights are listed by that count first, then by score, so "what to fix first" comes first. Insights about Done Tasks come last and never show the count (IC-11).

**IC-7 Insights update straight after a change.** On read, recompute Insights when any Task History or assignee change in the Project is newer than the stored Insights' `computed_at`, not only when they are 15 minutes old (extends §5.9). So a visitor who unblocks or finishes a Task sees the Insights change on their next look.

**IC-8 "Finish these first".** A small section **above the Insights list** on the Project overview, titled **"Finish these first"**, subtitle *"Ranked by how many problems finishing each would clear."*
- For each unfinished Task, rerun the existing Health calculation (`computeProjectHealth` in `workflowMetricsService.ts`) with that Task set to Done and everything else unchanged. Record which **Attention Items** that clears (the Task itself no longer Idle or Overdue; Dependent Tasks whose Open Dependencies all go away) and whether the Project Health rating would change.
- It lists the **top 3** Tasks, ranked by: (1) would change the rating; then (2) most Attention Items cleared; then (3) most Tasks held up (IC-6).
- Tasks that clear no Attention Item are left out; if none clears any, the section is hidden. (Finishing an ordinary Task can even *lower* the internal score slightly, because the Idle/Overdue shares are taken over fewer unfinished Tasks; such Tasks never appear.)
- Each row opens the Task when clicked and reads, e.g.:
  > **Resolve payment-service integration**
  > Unblocks 3 Tasks · no longer Overdue · no longer Blocked
  > ⬤ At Risk → ⬤ Healthy if finished ← only when the rating would change, in the Health badge colours
- Together with IC-7, finishing a listed Task visibly changes the rating, the Attention count and Insights, which shows the whole loop working.
- On screen, never use "bottleneck" (glossary).

**IC-9 No Health Score on screen.** The 0–100 Health Score stays internal: it only decides the rating (Healthy / At Risk / Critical), as today. It is never shown, and "Finish these first" never talks in points. Reason: the leading PM tools (Linear, Asana, ClickUp, Jira, monday.com) use status ratings such as On Track / At Risk / Off Track, not a score out of 100; there is no accepted standard for such a score, and showing one invites "how was this calculated?". The "Project health" card stays as it is: rating badge, summary, Progress, Tasks done, and **"Attention: N need review"**, which counts Attention Items, so "Finish these first" ties directly to a number already on screen.

**IC-10 Identical data gives identical Insights.** Recalculating unchanged data flags the same Insights with the same scores, in every Demo Workspace. Isolation Forest runs with a fixed random seed, and receives its rows in an order based on their measured values, not their ids. The detection method and cutoff are unchanged. Results may still change as durations grow with time. Reason: IC-7 recalculates after every change, so a Task near the cutoff made cards come and go.

**IC-11 Done Tasks keep their Insights, marked Done.** A Waiting or Handoff Insight describes history, so it stays after its Task is Done and shows a "Done" marker. It still counts in the totals. (Rejected: hiding it, which also removes real history and shrinks the demo; leaving it unmarked, which reads as a live problem.)

**IC-12 Focus wording.** The Focus card doesn't say "recently": Tasks Started has no time limit. It reads, e.g., *"Has started 6 Tasks in this Project."* (revised 2026-12-08, ticket 36).

### Decisions log

- Showing the method (IQR / Isolation Forest), score and cutoff on the card face was rejected: everyday users don't care about the math. The card shows the Baseline comparison; "See the evidence" shows the comparisons behind it (IC-4, IC-5).
- Showing the score against the cutoff inside "See the evidence" was dropped (owner decision, 2026-12-08): a recruiter does not know how it is calculated, so it adds nothing.
- Naming the method ("Isolation Forest", "outlier test (IQR)") inside the panel was also dropped (owner decision, 2026-12-08), for the same reason. Method and sample size are still stored.
- Rejected button names: "Why flagged?" (sounds accusatory); an ⓘ icon (easy to miss).
- Rejected section names: "Biggest wins" (reads as past achievements), "Top priorities" (clashes with **Priority**).
- Rejected Health Gain wording: "+11 Health", "Health 58 → 69", "Raises Project Health by 11 points" (all need the hidden score; see IC-9).

### To discuss later

- **Demo-only nudge.** A one-line hint in Demo Workspaces, e.g. *"Mark one Done and watch Health and Insights update"*, near "Finish these first". Deferred, not rejected. (Rejected alternatives: a tip in the demo banner, which may not be on the page that shows the Task; a pop-up when the Task appears, which is intrusive and fiddly.)
- **Tickets 21–23** (browser checks, merging `feature/demo-subtask-sections` and `feature/demo-atlas-sections`) are set aside, not dropped. IC-1 edits the same fixture as ticket 23, so plan the merge order before implementing IC-1.

### Out of scope for this upgrade

Responsive layout (ticket 18), new features beyond IC-1–IC-12, and refactors.
