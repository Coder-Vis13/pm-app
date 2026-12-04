# Demo mode, authentication and invitations: design and MVP plan

Status: proposed · Date: 2026-12-02 · Branch: `feature/sandbox-demo`

> **⚠️ Draft — the implementation plan (§8) will change.** The design decisions in §1–§7 stand. The implementation plan in §8 is pending revision and will be changed. Do not start implementing from §8 until this notice is removed.

## 1. TL;DR

- **A minimalist public landing page (`/`)** is the front door: **Try the demo**, **Sign up** and **Sign in** are all visible before anyone enters the app (§6.4).
- **Delete the in-memory demo mode.** Replace it with **Demo Workspaces**: when a visitor clicks **"Try the demo"**, they are signed in as a **Supabase anonymous user**. The backend then seeds a **private, real-database Workspace** for them from the existing fixtures in `backend/src/demo/demoData.ts`. From there they use the *same* routes, services, triggers and Insight pipeline as a real user.
- **Auth = Supabase Auth (email + password) on the frontend.** The backend verifies a Bearer JWT with `supabase.auth.getClaims()`. This replaces the spoofable `X-User-Id` header. The Express backend stays the **only** authorization layer (service-role key). The wide-open `allow all for demo` RLS policies are dropped so the soon-to-be-public anon key can't read or write tables directly.
- **Invitations = email-bound, single-use links.** A Workspace Admin enters one or more email addresses. The app stores each Invitation in its **own table** and emails a unique link. The invitee signs in or signs up (with Supabase Auth) **as that email address**, then accepts, and joins as a Workspace Member. Supabase's built-in `inviteUserByEmail` is **not** used; §11 explains why. Joining a Workspace grants **no** Project Roles.
- **In a Demo Workspace, invitations are disabled** (with a "Create an account to invite teammates" prompt). Membership and Role management *do* work against **pre-seeded fictional teammates**, so recruiters can still try the feature without any real email addresses.
- Estimated effort: **~5–7 focused days** for the MVP. It removes ~2,000 lines of duplicated demo code and adds roughly 1,000.

## 2. What exists today (verified)

| Area | Current state | Evidence |
|---|---|---|
| Demo switch | Build-time flag `VITE_DEMO_MODE`. The whole frontend bundle is either demo or real. The client sends `x-demo-mode: true` and a hard-coded `X-User-Id`. | `frontend/src/lib/api-client.ts` |
| Demo backend | A parallel in-memory implementation. `demoMode` middleware trusts the header, and `requireUser` short-circuits to `DEMO_USER_ID`. There are **52 `if (req.isDemoMode)` branches** across 8 route files, calling `demoDataService.ts` (948 lines), which re-implements access checks, CRUD, history and analytics loading over `demoData.ts` (997 lines). | `backend/src/middleware/demoMode.ts`, `middleware/auth.ts`, `routes/*.ts`, `services/demoDataService.ts`, `demo/demoData.ts` |
| Demo state | `let demoData = createInitialDemoData()`: **one module-level object shared by every visitor**. It never resets except on process restart, and is lost on every redeploy or serverless cold start. | `backend/src/demo/demoData.ts:992` |
| Demo dates | Fixtures use absolute dates (Jul–Oct 2026), so "Overdue", Health and Insights drift every day the demo is live. | `demoData.ts:212+` |
| Real auth | None. `requireUser` accepts any `X-User-Id` that exists in `app_user`. **Anyone can act as anyone.** | `backend/src/middleware/auth.ts` |
| Supabase usage | Backend only, with the service-role key (bypasses RLS). The frontend has no Supabase client. | `backend/src/lib/supabaseClient.ts` |
| RLS (live DB) | RLS is enabled, but **every public table has `allow all for demo` → `{public}`, `USING (true)`**. This is harmless only while no client holds the anon key; once Auth ships, the key is public and every table becomes world-readable and writable through PostgREST. | `pg_policies` (live), `supabase/migrations/20260625185918_remote_schema.sql:1181+` |
| Signup provisioning | Already exists: `handle_new_user()` on `auth.users` inserts `app_user` + "My Workspace" + an Admin `workspace_members` row. `auth.users` currently has 0 rows. | migration `:527`, live DB |
| `app_user` | No FK to `auth.users`, so fictional teammates can exist as plain `app_user` rows. `email` is unique but nullable (anonymous users have no email). | migration `:210`, schema |
| Membership / Roles | `accessService.ts` implements Owner/Member/Role rules. A Workspace Member with no Project Role is a Viewer. Project routes exist: `GET/POST /:projectId/members` (upsert = add or change Role) and `DELETE /:projectId/members/:memberUserId`. **No workspace-member routes, no members UI.** The frontend only calls `getProjectMembers` for assignee pickers. | `services/accessService.ts`, `services/membershipService.ts`, `routes/projects.ts:57,122,148`, `frontend/src/api/user.ts` |
| Project creator | Becomes **Editor** (glossary + `projectService.createProject`). **No code path ever grants Project Admin.** `addProjectMember` and `deleteProject` both require Project Admin (chicken-and-egg), and `requireProjectAccess` gives Workspace Members only implicit Viewer access. So through the API, nobody can add or remove Project Members or delete a Project, including the Workspace Owner. Verified live: none of the 3 projects has a Project Admin, and "Valid Project" has no Project Members at all. | `backend/src/services/projectService.ts:35,126`, `membershipService.ts:43`, `accessService.ts:136-172`, live DB |
| Workspace Roles | `workspace_members.role` (admin/editor/viewer) is stored but **never read** by any access check. Only "is Owner" / "is a Member" matter today. | `accessService.ts`, `workspaceService.ts` |
| One workspace per owner | Unique index `one_workspace_per_user`. | migration `:228` |
| History triggers | `log_task_history` (attributed via `updated_by`) and `log_task_assignee_change` fire on insert, so seeding produces "created" rows stamped `now()`. | live function def |
| Migrations | `supabase/migrations/` lags the live DB (live `task` has `updated_by`, `version`). `pg_cron` is not installed. | live DB |

**Verdict on the current demo:** it isn't just unfinished; the approach itself is the problem.
1. Visitors share state, so recruiter B sees (or loses) recruiter A's edits.
2. Every feature has to be built twice, and the two copies already drifted once (ADR-0001 §A fixed demo `insight_type`s that didn't match the real pipeline).
3. The demo doesn't prove the real system works. A reviewer reading the code sees a mock.
4. Reset only happens on a restart.
5. It's tied to the fake auth that has to go anyway.

## 3. Requirements

- R1. A recruiter reaches a populated, interactive Workspace in **≤ 2 clicks, with no signup or email**.
- R2. Full CRUD on Tasks, Sections, Projects, Dependencies and Assignees, plus Insights and Health on realistic history.
- R3. Each visitor's changes are **isolated** from other visitors' and **persist** across reloads during their visit.
- R4. The demo can be **reset** on demand and is **cleaned up** automatically.
- R5. Real users can sign up and sign in; the server enforces authorization; nobody can impersonate anyone.
- R6. Workspace Admins can invite people and manage Members and Roles (Workspace + Project).
- R7. The demo never sends anything to a real address.
- R8. Small, low-refactor MVP. The code should read as credible engineering to a reviewer.

## 4. Is a demo even the right approach?

What portfolio and SaaS products actually do, and how each fits:

| Approach | Used by | Fits? |
|---|---|---|
| Screenshots / Loom video in README | Most junior portfolios | **Necessary but not sufficient.** Recruiters skim. Do it anyway (60-sec GIF). It doesn't prove the app works. |
| Shared demo account (`demo@… / password` in README) | Very common | Typing credentials is friction. Shared state gets vandalised. Needs a reset cron. Fails R3. |
| Client-side mock (MSW/localStorage) | Some frontend portfolios | Isolated, but the same duplication problem as today. Backend, triggers and Insights go unexercised, so it hides the most impressive part. Fails R8 credibility. |
| Current in-memory server demo | — | Fails R3, R4 and R8 (§2). |
| **Per-visitor sandbox in the real DB via anonymous auth** | Linear-, Notion- and Vercel-template-style "try without signup"; Supabase ships anonymous sign-ins for exactly this | **Meets all of R1–R8.** One code path. The demo *is* the product. |
| Separate demo deployment + DB with nightly reset | Larger products | Two deployments to maintain, still shared state. Overkill. |

**Decision:** keep a demo, implement it as **anonymous-auth Demo Workspaces**, and add a short README GIF. The demo is the main thing that makes the project credible to recruiters, and done this way it costs *less* code than the current one.

## 5. Options compared (the three problems together)

| | A. Fix current in-memory demo (per-session stores) + add Auth separately | B. Shared seeded demo account + Auth | **C. Anonymous-auth Demo Workspace + Auth (recommended)** |
|---|---|---|---|
| Recruiter friction | 1 click | Copy creds, log in | **1 click** |
| Isolation | Per session (in memory) | None | **Per visitor (DB)** |
| Persistence | Lost on restart/deploy | Yes | **Yes, until cleanup** |
| Reset | Restart / custom | Cron for everyone | **Per-visitor "Reset demo" + cron purge** |
| Code duplication | ~2k lines kept + grows with every feature | None | **None; ~2k lines deleted** |
| Exercises real backend, triggers, Insights | No | Yes | **Yes** |
| Invitations in demo | Fake again | Real invites from a shared account → abuse | **Disabled; membership works on fictional teammates** |
| Security surface | Header spoofing stays unless rewritten | Shared password public | Anonymous sign-up abuse (Supabase per-IP sign-in limit; further limits optional/very low priority) |
| Effort | Medium, recurring | Low | **Medium, one-off** |
| Long term | Every feature ×2 | Vandalism, support | Upgrade path: anonymous → real account keeps data |

**C is the clear winner.** A's ongoing cost and B's shared state both disqualify them.

## 6. Recommended architecture

### 6.1 Identity and auth

```
Browser ── supabase-js (anon/publishable key) ── Supabase Auth
   │  Authorization: Bearer <access JWT>
   ▼
Express ── requireUser: supabase.auth.getClaims(jwt) → req.userId = sub, req.isAnonymous = is_anonymous
   │      (service-role client; all authz in accessService.ts as today)
   ▼
Postgres (RLS on, NO client policies → anon/authenticated roles get nothing)
```

- **Frontend:** add `@supabase/supabase-js`, `src/lib/supabase.ts`, and an `AuthProvider` (session from `onAuthStateChange`). Routes: `/` (landing), `/login`, `/signup`, `/invite/:token`, and a guarded app shell at `/app` (§6.4). The `api-client.ts` interceptor attaches `Authorization: Bearer ${session.access_token}`. Remove `VITE_USER_ID`, `VITE_DEMO_MODE` and `DEMO_USER_ID`.
- **Sign-up:** email + password. Pass `options.data.name`. **Turn email confirmation on** (revised; see §11.4). Email-bound Invitations only mean something if a session's email is proven, and Supabase warns that with confirmation off anyone can sign up with an address they don't own. This needs **custom SMTP** (e.g. Resend), which Invitations need anyway. Recruiters are unaffected, since the demo uses anonymous sign-in. OAuth (GitHub/Google) is deferred.
- **Backend `requireUser`** (`backend/src/middleware/auth.ts`): read the Bearer token and call `supabase.auth.getClaims(token)`. With the project's asymmetric JWT signing keys this verifies locally via JWKS, so there's no network round-trip per request (relevant given the earlier "reduce latency" work). On failure, return 401. Set `req.userId = claims.sub` and `req.isAnonymous = claims.is_anonymous === true`. `getUserId()` in `utils/auth.ts` stays unchanged, so **no service signature changes**.
- **Delete:** `middleware/demoMode.ts`, the `isDemoMode` global type, and the `X-User-Id` path.
- **`handle_new_user()`:** read `new.raw_user_meta_data->>'name'`, falling back to the email's local part, or `'Guest'` for anonymous users. Keep the workspace creation.
- **RLS:** a migration drops every `allow all for demo` policy and the unused `project members can access …` policies. RLS stays enabled with no policies, so direct table access through the public key is denied and only the service role (backend) reads or writes. **This must ship in the same release as the frontend anon key.** Writing full RLS policies is deferred: two authorization layers would need to be kept in sync, which isn't worth it while all data access goes through Express.

### 6.2 Demo Workspaces

**Flow:**
1. A visitor on the **landing page** (`/`) clicks **"Try the demo — no sign-up"**. A secondary "or try the demo" link on `/login` and `/signup` does the same.
2. The frontend calls `supabase.auth.signInAnonymously()`. The trigger creates `app_user` + workspace + Admin membership.
3. The frontend calls `POST /api/demo/workspace`. The backend requires `req.isAnonymous` and seeds the caller's workspace **if it has no Projects** (idempotent), renaming it from "My Workspace" to the fixture's "Northstar Product Studio" (see `docs/features/demo-mode/2026-12-04-spec.md` Q11), then returns `{ workspaceId, projectId }`.
4. The frontend redirects to the main Project's overview, where Insights are already visible.
5. The session lives in localStorage, so returning the same day restores the same workspace.

**Seeding** (`backend/src/services/demoSeedService.ts`, replacing `demoDataService.ts`):
- **Reuse `demoData.ts` fixtures as-is.** Map every fixture ID to a fresh `randomUUID()` so many sandboxes can coexist. Map the fixture's demo-user ID to the caller's ID.
- **Fictional teammates:** the fixture's other people (the 4 fixed IDs already in `app_user`) become **global persona rows**. They're seeded once by migration with names like "Priya Shah" and `@example.invalid` emails (the reserved TLD, so nothing can be delivered), and are reused as Members of every Demo Workspace. `workspace_members_unique (workspace_id,user_id)` allows this. Seed them with mixed Roles, and **leave at least one persona as a Workspace Member with no Project Role**, so the recruiter has someone to "add to project → set Role".
- **Shift time:** move every timestamp and date forward by whole weeks, `floor((now − fixtureAnchor) / 7 days)` weeks, where the anchor is the latest fixture *event* (creation or history), not the latest date. Weekdays and Working-Hours durations stay exactly as authored, events stay ≤ now, later Due Dates stay in the future, and no snapping is needed. That way Overdue, Health and Insights always look current. *(Revised 2026-12-04; was "latest fixture date, then snap to Working Hours". See `docs/features/demo-mode/2026-12-04-spec.md` Q2.)*
- **History:** insert projects → sections → tasks → assignees → dependencies. Then **delete the trigger-generated `task_history`/`assignee_event` rows for the seeded tasks** and insert the fixture's curated history (with shifted timestamps). This avoids disabling triggers, which would take table locks.
- **Insights:** don't insert the fixture's `projectInsights`. Call the real `computeProjectInsights` after seeding, so the Demo Workspace shows real pipeline output. (If that's too slow for first paint, compute in the background and let the page's existing 15-min cache path pick it up.)
- **Atomicity:** if any step fails, call `purge_workspace_data(ws)` (below) and return 500. The client retries once. A single SQL `seed_demo(payload jsonb)` RPC is a later improvement.

**Reset:** a "Reset demo" button in the demo banner asks for confirmation (see `docs/features/demo-mode/2026-12-04-spec.md` Q10), then calls `POST /api/demo/workspace/reset` (anonymous only) → `purge_workspace_data(ws)` → seed again.

**Cleanup:** a migration adds a SQL function `purge_workspace_data(ws uuid)`. It deletes in FK-safe order: `task_dependencies` (no cascade), `project_insights`, `workflow_event`, `task_history`/`assignee_event`/`cryptographic_audit_log` for the workspace's tasks, then `task` (cascades assignees and comments), `section`, `project` (cascades members), and keeps `workspace`. A second function, `purge_expired_demo_users()`, purges and deletes the workspace, `workspace_members`, the `app_user` row and the `auth.users` row for `is_anonymous` users older than **7 days**. Schedule it daily with **pg_cron** (enable the extension; it's available on the free tier).

**Demo UI:** a slim banner reads "Demo workspace · your changes are private and deleted after 7 days · [Reset demo] [Create account]". "Create account" (upgrading an anonymous user via `updateUser({email,password})` so the data is kept) is **deferred**. For the MVP the button signs out and goes to `/signup`.

**Abuse limits:**
- Supabase's built-in anonymous sign-in rate limit per IP (keep the default).
- *Very low priority, optional: may or may not be implemented in the future; not part of Demo Mode. See `docs/features/demo-mode/2026-12-04-spec.md` Q8.*
  - `express-rate-limit` on `/api/demo/*` (e.g. 10/hour/IP).
  - A per-workspace cap on Task/Project counts for anonymous users (e.g. 500 tasks), enforced in `taskService`/`projectService` create paths when `req.isAnonymous`. Pass the flag down or check the workspace owner.

Cloudflare Turnstile CAPTCHA is deferred until abuse is actually seen.

### 6.3 Membership, Roles and Invitations

> Revised 2026-12-02. The invitation design is now **email-based** and lives in full in **§11**. This section keeps the membership rules and points to §11 for Invitations.

**Domain rules** (details and rationale in §11.5). *The Role and membership rules below are already in `docs/glossary.md` (updated 2026-12-02); **Invitation** and **Demo Workspace** are added when those features ship.*
- **Invitation**: a pending offer, sent to one email address, to join a Workspace with a given Workspace Role. It is accepted through a unique, single-use link that only that email's account can use. It expires after 7 days and can be resent or cancelled.
- **Demo Workspace**: a temporary Workspace given to an anonymous visitor, pre-filled with fictional Members; it cannot send Invitations.
- **Workspace membership ≠ Project membership.** Joining a Workspace grants no Project Role. Until added to a Project, a Workspace Member can only *view* it (the existing implicit-Viewer rule), is not listed as a Project Member, and cannot be an Assignee.
- **Project creator becomes Project Admin** (glossary change; today it is Editor, which leaves every new Project with no Admin; see §2).
- **Workspace Admins manage every Project's Members** and can delete Projects in their Workspace. They do *not* get Editor rights over Tasks; work rights still follow their Project Role. Implemented as one check, `requireProjectManager`.
- Removing someone from a Workspace removes their Project memberships and Task assignments (reuse `removeUserFromProject` for each Project). The Workspace Owner can't be removed or demoted. Members can leave a Workspace themselves.

**Membership API** (extend `routes/workspaces.ts`, `routes/projects.ts`):

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/api/workspaces/:id/members` | Workspace Member | Joins `app_user`. |
| PATCH | `/api/workspaces/:id/members/:userId` | Workspace Admin | Change Workspace Role; can't target the Owner. |
| DELETE | `/api/workspaces/:id/members/:userId` | Workspace Admin, or self | Cascades Project memberships + assignments; the Owner can't be removed. |
| POST/DELETE | `/api/projects/:id/members[/:userId]` | Project Admin or Workspace Admin | Existing routes. The new Project Member must already be a Workspace Member (the `project_member_workspace_check` trigger already enforces this). |

**Invitation API, schema and flows:** see §11.6–§11.8.

**UI:**
- **Workspace settings → Members**: a table (name, email, Workspace Role select, Remove), an **Invite members** button (multi-email dialog), and a pending-Invitations list with Resend / Copy link / Cancel.
- A **Project → Members** dialog with an "Add member" picker drawn from Workspace Members, a Role select, and Remove.
- An `/invite/:token` page (§11.8).
- The workspace switcher in the sidebar lists Workspaces you're a Member of (`listWorkspaces` already returns them). The current Workspace is remembered, so after accepting an Invitation you land in the inviting Workspace.

**Demo behaviour:** the Invite button is visible but disabled, with a tooltip "Create an account to invite teammates". The backend also rejects invite creation and acceptance for anonymous users (defence in depth). Member and Role management works fully on the fictional teammates.

### 6.4 Landing page and routing

Added 2026-12-02. The public front door: every option is visible before anyone enters the app.

**Current state (verified):** the frontend has **no URL routing**. `main.tsx` renders `App` → `SidebarLayout`, which switches pages (Home, My Tasks, Project, Section) through in-memory `selected` state. `react-router` is already a dependency but unused. Every visitor lands directly in the app.

**Routing (minimal refactor):** add `react-router` at the **top level only**. `SidebarLayout` and its state-based navigation stay exactly as they are, mounted under `/app`.

| Route | Access | Page |
|---|---|---|
| `/` | Public | **LandingPage** (new) |
| `/login`, `/signup` | Public | Auth pages (§6.1) |
| `/invite/:token` | Public | Invitation page (§11.8); deep links bypass the landing page |
| `/app/*` | Session required (real or anonymous) | Existing `SidebarLayout`, unchanged |
| anything else | — | Redirect to `/` |

**Landing page design** (minimalist, one screen, no scrolling on desktop; reuses the existing shadcn `Button`/`Card` and Tailwind styles):
- App name + a one-line description, e.g. "Plan Projects, track Dependencies, and see where work gets stuck."
- Three short feature lines (Projects & Dependencies · Project Health · Insights). An optional single screenshot is fine, but no carousel or marketing sections.
- **Three actions, all visible at once:**
  1. **Try the demo — no sign-up** (primary button), with the helper text "A private sandbox with sample data. Deleted after 7 days."
  2. **Sign up** (secondary button) → `/signup`.
  3. **Sign in** (secondary button or link) → `/login`.
- Footer: GitHub link to the repo (useful for recruiters).

**Behaviour by session state:**

| Visitor | Landing page shows |
|---|---|
| No session | All three actions as above. |
| Real (non-anonymous) session | Redirect straight to `/app`, so returning users skip a click. |
| Anonymous (demo) session | **Continue your demo** (primary) instead of "Try the demo", plus Sign up / Sign in. Choosing Sign up or Sign in first signs out of the demo. |

**Functions needed (frontend):**
- `startDemo()` (in `lib/demo.ts`): `supabase.auth.signInAnonymously()` → `POST /api/demo/workspace` → navigate to `/app`, passing the seeded `projectId` in router state. `SidebarLayout` reads it once as its initial selection; this is its only change. The button shows "Setting up your demo workspace…" and offers retry on error. Double clicks are ignored while the request is in flight.
- `useSession()` from `AuthProvider` (§6.1): exposes `session` and `isAnonymous`. Used by the landing page and the route guards.
- `RequireSession` guard for `/app/*` (no session → `/`), and `RedirectIfSignedIn` for `/`, `/login`, `/signup` (real session → `/app`).
- `signOut()` returns to `/` (from the sidebar, and from the demo banner's "Create account", which then opens `/signup`).
- **Backend wake-up:** the landing page fires a background `GET /health` when it mounts, so a sleeping free-tier backend is warm by the time someone clicks. It costs nothing and causes no UI change.

**Functions needed (backend):** none beyond `POST /api/demo/workspace` (§6.2). The landing page is static.

**Deployment note:** client-side routes need an SPA fallback rewrite on the static host (e.g. `vercel.json` rewrites, or `_redirects` on Netlify), so `/app`, `/login` and `/invite/…` load `index.html` on refresh.

**Not doing:** a marketing site, pricing, testimonials, animations, a separate landing deployment, or SEO work.

**Effort:** ~0.5 day (router + landing page + guards). The demo button's wiring is part of the demo slice.

## 7. MVP vs deferred

**MVP (must ship):**
1. Supabase Auth (email/password) + Bearer-JWT `requireUser`; remove `X-User-Id`.
2. Drop the permissive RLS policies (same release).
3. Demo Workspaces: anonymous sign-in, seeding from fixtures with ID remap and time shift, reset, 7-day pg_cron purge, banner.
4. Delete `demoDataService.ts`, `demoMode.ts`, all `isDemoMode` branches, and `VITE_DEMO_MODE`.
5. Workspace members list / change Role / remove; Project member add / change Role / remove UI; Workspace Admins can manage Project Members; Project creator becomes Project Admin (+ backfill for existing Projects); Workspace Roles enforced (§11.5).
6. Email Invitations (§11): invite one or more emails, email-bound single-use links, sign-in/sign-up-then-accept, pending list with Resend / Copy link / Cancel; blocked for anonymous users.
7. Custom SMTP (one provider, e.g. Resend) used by both Supabase Auth and the backend, with email confirmation on. *(Revised: previously deferred.)*
8. Invitation send limits. (Rate limit on `/api/demo/*` + per-workspace size caps for anonymous users: very low priority, optional; may or may not be implemented.)
9. README: "Try the demo" link + 60-sec GIF + a short architecture note.
10. Minimalist public landing page with **Try the demo / Sign up / Sign in**, plus top-level URL routing (§6.4).

**Deferred (with reasons):**
- **Anonymous → permanent account upgrade** that keeps demo data: nice, not needed to evaluate the app.
- **Password reset, OAuth:** password reset is now cheap (SMTP exists), so it's the first follow-up; OAuth isn't needed.
- **Full RLS policies / frontend direct-to-DB reads:** the backend is the single authz layer.
- **CAPTCHA (Turnstile):** add only if abuse appears.
- **Shareable multi-use invite links, inviting straight into a Project, invite expiry settings, "pending Invitations for my email" inbox, transferring Workspace ownership, private Projects, audit log of membership changes.**
- **Transactional seeding via a SQL RPC.**

## 8. Prioritised implementation plan

> **⚠️ Pending revision.** This plan is a first draft. It will be changed and modified based on the project owner's upcoming feedback. Treat the slices, order and estimates below as provisional.

Each step is a mergeable slice. Track them as `.scratch/auth-demo-invitations/issues/NN-*.md`, following `docs/agents/issue-tracker.md`.

| # | Slice | Key files | Est. |
|---|---|---|---|
| 01 | **Baseline migrations**: `supabase db pull` so `supabase/migrations` matches live (`updated_by`, `version`, current `log_task_history`). | `supabase/migrations/` | 0.25d |
| 02 | **Backend JWT auth**: `requireUser` via `getClaims`; `req.isAnonymous`; remove `demoMode` middleware and the header path. Temporarily keep the `isDemoMode` branches compiling by hard-wiring `false`. | `middleware/auth.ts`, `app.ts`, `utils/auth.ts` | 0.5d |
| 03 | **Frontend auth + landing page**: top-level router (`/`, `/login`, `/signup`, `/app`), `LandingPage` (Sign up / Sign in live; Try the demo wired in 07), supabase client, `AuthProvider`, route guards, Bearer interceptor, sign-out in sidebar. `handle_new_user` reads `name`. | `frontend/src/lib/{supabase,api-client}.ts`, `main.tsx`, `App.tsx`, new `pages/LandingPage.tsx`, new `pages/auth/*`, migration | 1.5d |
| 04 | **Lock down RLS**: drop permissive policies. Ships together with 03. | migration | 0.25d |
| 05 | **Demo seeding**: `demoSeedService.ts` (ID remap, time shift, history replace, run real insights), `routes/demo.ts` (`POST /workspace`, `/workspace/reset`), persona migration, `purge_workspace_data`. | `demo/demoData.ts` (reuse), new service + route, migration | 1.5d |
| 06 | **Delete the old demo path**: remove all `isDemoMode` branches, `demoDataService.ts`, `demoConfig.ts`, the `computeDemoProjectInsights` / `loadDemoProjectAnalyticsSnapshot` helpers, and `VITE_DEMO_MODE`. | `routes/*.ts`, `services/insightsService.ts`, `projectAnalyticsDataService.ts`, `workflowMetricsService.ts`, `metricsExtractorService.ts` | 0.5d |
| 07 | **Demo UX**: wire the landing page's "Try the demo" button (`startDemo`), "Continue your demo" state, banner with Reset, pg_cron purge job. | `pages/LandingPage.tsx`, new `lib/demo.ts`, new `components/DemoBanner.tsx`, `taskService.ts`, `projectService.ts`, migration | 0.5d |
| 08 | **Membership management** (*partly done 2026-12-02: creator → Project Admin, `requireProjectManager`, backfill migration written but not yet applied*): workspace member routes; `requireProjectManager`; Members page + Project Members dialog. | `services/membershipService.ts`, `accessService.ts`, `routes/workspaces.ts`, `routes/projects.ts`, new frontend pages | 1d |
| 09 | **Invitations** (revised; see §11): custom SMTP + confirmation on, `workspace_invitation` table, email sender, invite/resend/link/cancel/preview/signup/accept routes, Invite-members dialog, pending list, `/invite/:token` page; anonymous blocked. | migration, `services/invitationService.ts`, `lib/mailer.ts`, `routes/invitations.ts`, frontend | 1.5–2d |
| 10 | **Docs**: update `docs/glossary.md` (Invitation, Demo Workspace, who manages Project Members); add ADR-0002 ("Demo via anonymous auth; backend as sole authz layer"); refresh `db_schema.md` and the README. | docs | 0.25d |

Order rationale: auth first (everything depends on a real `userId`); RLS together with the public key; demo before membership because it's what recruiters see first; invitations last because recruiters can't exercise them anyway.

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| The anon key ships while permissive policies still exist → whole DB exposed | Slices 03 and 04 ship in one release; a checklist item verifies `select * from pg_policies where schemaname='public'` is empty. |
| Anonymous sign-up spam fills the DB | Supabase per-IP limit, 7-day purge; `/api/demo` rate limit and size caps are a very low-priority optional addition; Turnstile ready as a fallback. |
| Seeding latency on first click | ~8 bulk inserts plus one Insight compute. Show a "Setting up your demo workspace…" state; background the Insight compute if it takes over ~2s. |
| Fixture drift vs schema | Seeding now goes through real tables, so type errors and constraint failures surface immediately instead of silently diverging (unlike the old demo). |
| Fictional personas shared across sandboxes | They're only ever Members; their `My Tasks` is never viewed. Emails use `.invalid`, so nothing is deliverable. |
| Purge deletes the wrong data | `purge_expired_demo_users` filters on `auth.users.is_anonymous = true` *and* workspace owner; covered by an integration test. |
| `getClaims` falls back to a network call if the project still uses the legacy HS256 secret | Switch the project to asymmetric JWT signing keys in the dashboard (one-time). |
| No verified sending domain → no Invitation or confirmation emails reach anyone | Buy a cheap domain and verify it with the email provider before slice 09. Until then, "Copy link" (§11.6) lets an Admin deliver the link by hand, and Mailpit captures all email locally. |
| Invitations used to spam strangers from your domain | Admins only, no anonymous users, ≤ 20 emails per request, ≤ 50 sends per Workspace per day, Resend at most once per minute per Invitation. |

## 10. Verification (when implemented)

- Backend tests (`backend/src/test/`): `requireUser` rejects a missing/forged token and accepts a valid one; anonymous callers get 403 on invite create/accept; invitation accept is single-use under two concurrent requests; seeding produces N projects/tasks with history/created timestamps ≤ now and Insights present; purge leaves no rows referencing the workspace.
- Manual (via the `run` skill or a browser):
  - Incognito → `/` shows the landing page with all three options → "Sign in" / "Sign up" open their pages → `/app` while signed out redirects to `/`.
  - Incognito → landing → "Try the demo" → populated overview with Insights → create/update/delete Tasks → reload, and changes persist.
  - A second incognito window gets a different workspace with no cross-talk.
  - Reset restores the fixtures.
  - Sign up → "My Workspace" → invite two emails → open the email in Mailpit → sign up from the link in another browser → accept → land in the inviting Workspace → confirm they're in no Project → add them to one Project → change their Role → remove them.
- Security: with only the anon key, `curl $SUPABASE_URL/rest/v1/task` returns `[]` or 401. Sending `X-User-Id` alone returns 401.

## 11. Workspace Invitations: baseline flow, Supabase Auth evaluation and MVP design

Added 2026-12-02. This section is the source of truth for Invitations. §6.3, §7 and §8 have been updated to match it.

### 11.1 Baseline flow (agreed)

1. An authorised Workspace Member (a **Workspace Admin**, which includes the Owner) opens **Workspace settings → Members** and selects **Invite members**.
2. They enter one or more email addresses and pick a Workspace Role (default Editor).
3. They send the Invitations. For each address, the system creates a **pending Invitation** and emails a **unique, email-bound link**.
4. The invitee opens the link. If they already have an account, they sign in; otherwise, they sign up.
5. After successful authentication and an explicit **Accept**, they become a **Workspace Member** of the inviting Workspace with the invited Role.
6. Admins can view pending (and expired) Invitations and **Resend** or **Cancel** them.
7. The new Member collaborates according to their access (§11.5). **Joining a Workspace grants no Project Roles.** Workspace membership and Project membership are separate, and each Project's Members are managed independently.

### 11.2 Should we use Supabase Auth's `inviteUserByEmail`?

**No.** Use Supabase Auth for *identity* (sign-up, sign-in, email confirmation, sessions), and keep Invitations in our own table with our own email.

`inviteUserByEmail` invites someone to *the Supabase project* (i.e. to create an account). It does not invite them to a Workspace, which is a concept Supabase doesn't know about. Compared against this app's needs:

| Need | `auth.admin.inviteUserByEmail` | Own `workspace_invitation` table + app email |
|---|---|---|
| Invite someone who **already has an account** (core case: people belong to several Workspaces) | ❌ Errors for an already-registered email | ✅ Same flow for new and existing accounts |
| Workspace + Role context | ❌ Only via `user_metadata`, which the user can edit, so it's untrusted for authorization | ✅ First-class columns, server-controlled |
| Side effects | ❌ Creates the `auth.users` row **immediately**. That fires `handle_new_user`, which creates an `app_user` **and a "My Workspace"** for someone who may never accept | ✅ Nothing is created until the person signs up |
| Cancel | ❌ Only by deleting the auth user | ✅ Set `cancelled_at` |
| Resend | ⚠️ Only while the user is unconfirmed | ✅ Rotate the token and re-send at any time |
| Expiry | ⚠️ Bound to the project-wide email-link expiry (at most 24 h) | ✅ 7 days, per Invitation |
| Pending list for Admins | ❌ Would have to query `auth.users` | ✅ A simple query |
| Email content (Workspace name, inviter) | ⚠️ One global template + `user_metadata` | ✅ Our own template |
| Needs custom SMTP? | Yes: the built-in sender only delivers to your Supabase org's team addresses | Yes, either way |

Every row either favours our own table or is a tie. The only thing `inviteUserByEmail` adds is "the link proves the person owns the inbox", and our token does the same job (§11.4). So the own-table approach is simpler *and* covers more cases.

**How Supabase Auth is still used:**
- Sign-in, sign-up and **email confirmation** (turned on; see §11.4).
- `auth.admin.createUser({ email_confirm: true })` for the "sign up from an Invitation" shortcut (§11.4).
- Custom SMTP configured in Supabase, using the **same provider** the backend uses for Invitation emails.

### 11.3 Email delivery

- One transactional email provider: **Resend**, over **SMTP**. The backend sends Invitation emails through a small `mailer` module built on **Nodemailer**. Supabase Auth is configured with the **same Resend SMTP credentials** for its confirmation emails. Final choice and rationale: §11.10.
- **Prerequisite:** a domain verified with Resend (SPF/DKIM). Without one, Resend only delivers to the account owner.
- **Local development:** point the mailer's SMTP settings at the local Supabase stack's **Mailpit**. Mailpit already runs with `supabase start`; its SMTP port must be exposed by uncommenting `smtp_port = 54325` under `[inbucket]` in `supabase/config.toml`. All email (ours and Supabase's) is captured there and nothing is delivered. Only environment variables differ between local and production, not code.
- If sending fails, the Invitation is still created and shows "Not delivered" in the pending list, with Resend and Copy link available. Sending happens after the database write, so a mail outage never loses an Invitation.

### 11.4 What "email-bound" means, and how it stays secure

- **The token:** 32 random bytes (base64url). Only its **SHA-256 hash** is stored, so a database leak can't be turned into working links. The link is `https://<app>/invite/<token>`.
- **The binding:** to accept, the signed-in user's **confirmed** email must equal the Invitation's email. Both are lowercased and trimmed. The backend reads the email from the verified JWT and also checks `email_confirmed_at` via the admin API; this is a rare path, so the extra call is fine. A forwarded link is useless to anyone else.
- **Why email confirmation must be on:** Supabase documents that with confirmation off, anyone can sign up with an address they don't own and it is marked confirmed. That would let someone holding a forwarded link register the invitee's address and accept. With confirmation on, a session's email is proven.
- **Avoiding the double-email for new invitees:** the Invitation link itself proves the person controls that inbox. So `/invite/:token` offers an inline sign-up form (name + password). It calls `POST /api/invitations/by-token/:token/signup`, and the backend creates the user with `auth.admin.createUser({ email: invitation.email, password, email_confirm: true, user_metadata: { name } })`. The frontend then signs in with the password and calls accept. One email, no second confirmation. The normal `/signup` page still sends a confirmation email.
- **Role:** the Role is fixed when the Invitation is sent. The invitee can't change it, and it isn't taken from client input on accept.
- **Single use:** accept is one conditional `UPDATE … SET accepted_at = now(), accepted_by = $user WHERE token_hash = $1 AND accepted_at IS NULL AND cancelled_at IS NULL AND expires_at > now() RETURNING *`, followed by an upsert into `workspace_members`. Two concurrent accepts → exactly one wins.
- **Token hygiene:** the backend never logs tokens; the invite page sets `Referrer-Policy: no-referrer`; Resend and Copy link **rotate** the token, so older links stop working.

### 11.5 Interaction with existing auth, schema, ownership and Roles

**Signup trigger (`handle_new_user`).** Every new account, including an invitee's, still gets its own "My Workspace" as Owner. This matches the glossary ("each account owns at most one Workspace, created when it signs up, and can also be a Member of other Workspaces") and `one_workspace_per_user`. After accepting, the frontend switches the current Workspace to the inviting one; the sidebar switcher shows both. No trigger change is needed for Invitations. Only the name change from §6.1 applies.

**`app_user`.** Created by the trigger at sign-up, as today. Invitations reference `app_user` only through `invited_by` / `accepted_by`. `app_user.email` stays unique; there's no FK to `auth.users`, as today.

**Workspace Roles become meaningful.** `workspace_members.role` exists but no access check reads it today (§2). MVP rules:

| Capability | Workspace Owner | Workspace Admin | Workspace Editor | Workspace Viewer |
|---|---|---|---|---|
| Rename / delete Workspace | ✅ | — | — | — |
| Invite, Resend, Cancel Invitations | ✅ | ✅ | — | — |
| Change Workspace Roles, remove Members | ✅ (can't be removed or demoted) | ✅ (not the Owner) | — | — |
| Create Projects (becomes their Project Admin) | ✅ | ✅ | ✅ | — |
| Manage any Project's Members, delete any Project | ✅ | ✅ | — | — |
| View every Project (implicit Viewer) | ✅ | ✅ | ✅ | ✅ |
| Leave the Workspace | — | ✅ | ✅ | ✅ |

`ROLE_RANK` in `accessService.ts` is reused for Workspace Roles via a new `requireWorkspaceRole(userId, workspaceId, minRole)`. The Owner is treated as Admin even if their row says otherwise.

**Project access: explicit rules (Workspace ≠ Project).**
1. **Joining a Workspace creates no `project_members` rows.** A new Member is a Project Member of nothing.
2. **Implicit view:** a Workspace Member who is not a Project Member can *view* any Project in the Workspace as a Viewer (the existing glossary rule and `requireProjectAccess` behaviour). They are not listed among Project Members, can't be an Assignee (the `check_task_assignee_project` trigger), and can't change work. This is deliberate and Linear-like ("everyone in the workspace can see, only members can act"). **Private Projects** that hide even this are deferred.
3. **Gaining a Project Role:** only by being added explicitly by a **Project Admin** or a **Workspace Admin**, who chooses Admin, Editor or Viewer. The person must already be a Workspace Member (the existing `project_member_workspace_check` trigger).
4. **Project creator becomes Project Admin.** Glossary change: today it's Editor, which is the root cause of the "no Project Admin anywhere" defect in §2. A one-off migration backfills existing Projects: each Project with no Admin gets its `created_by` as Admin (if that user is still a Workspace Member).
5. **Workspace Admins have Member management on every Project** (add, change Role, remove) and can delete Projects. They do **not** get Editor rights over Tasks unless they hold that Project Role. This keeps the glossary rule that the Owner/Admin's *work* rights depend on their Project Role, while guaranteeing every Project is always manageable. Because of this, no "last Project Admin" guard is needed.
6. **Leaving or removal:** removing someone from a Workspace deletes their `project_members` rows and Task assignments in all of its Projects (reusing `removeUserFromProject`). Their Task History stays.

**Authorization placement.** All checks stay in Express (`accessService` / `membershipService` / new `invitationService`) using the service-role client. `workspace_invitation` gets RLS enabled with no policies, like every other table after §6.1's lockdown.

**Routes and `requireUser`.** `app.ts` applies `requireUser` to everything after `/health`. The two token-only endpoints (preview and sign-up-from-invite) must be mounted **before** `requireUser`. Everything else stays behind it.

### 11.6 Schema and API

```sql
create table workspace_invitation (
  id            uuid primary key default gen_random_uuid(),
  workspace_id  uuid not null references workspace(id) on delete cascade,
  email         text not null check (email = lower(btrim(email))),
  role          role_type not null default 'editor',
  token_hash    text not null unique,
  invited_by    uuid not null references app_user(id),
  created_at    timestamptz not null default now(),
  expires_at    timestamptz not null default now() + interval '7 days',
  last_sent_at  timestamptz,               -- null = never delivered
  send_count    int not null default 0,
  accepted_by   uuid references app_user(id),
  accepted_at   timestamptz,
  cancelled_at  timestamptz
);
-- at most one open Invitation per email per Workspace (expired ones are re-sent, not duplicated)
create unique index workspace_invitation_open_unique
  on workspace_invitation (workspace_id, email)
  where accepted_at is null and cancelled_at is null;
alter table workspace_invitation enable row level security; -- no policies
```

Status is derived, not stored: `accepted` / `cancelled` / `expired` (`expires_at <= now()`) / `pending`.

| Method | Path | Auth | Who | Behaviour |
|---|---|---|---|---|
| POST | `/api/workspaces/:id/invitations` | JWT | Workspace Admin, not anonymous | `{ emails: string[], role }`. ≤ 20 per request; dedupes and normalises. Returns a **per-email result**: `invited` / `already_member` / `already_invited` (re-sent if expired) / `invalid_email` / `not_delivered`. |
| GET | `/api/workspaces/:id/invitations` | JWT | Workspace Admin | Open Invitations (pending + expired) with derived status, inviter, `last_sent_at`. Never includes tokens. |
| POST | `/api/invitations/:id/resend` | JWT | Workspace Admin of that Workspace | Rotates the token, resets `expires_at` to +7 days, emails it. At most once per minute. |
| POST | `/api/invitations/:id/link` | JWT | Workspace Admin | Rotates the token and returns `{ url }` for **Copy link** (fallback before email works; also used by tests). The link is still email-bound. |
| DELETE | `/api/invitations/:id` | JWT | Workspace Admin | Sets `cancelled_at`. |
| GET | `/api/invitations/by-token/:token` | none | Token holder | `{ workspaceName, inviterName, role, email (masked, e.g. a***@x.com), status, accountExists }`. |
| POST | `/api/invitations/by-token/:token/signup` | none | Token holder | `{ name, password }`. Only if the Invitation is pending and the email has no account; creates a confirmed user. 409 if the account exists. |
| POST | `/api/invitations/by-token/:token/accept` | JWT | Signed-in, not anonymous, confirmed email = Invitation email | Atomic single-use accept + membership upsert → `{ workspaceId }`. |

Error codes: 404 unknown token · 410 expired / cancelled / already used · 403 wrong account, anonymous, or not an Admin · 409 already a Member (at creation) or account exists (signup) · 429 send limits.

### 11.7 Edge cases and decisions

| # | Case | Decision |
|---|---|---|
| 1 | Invitee already has an account | Preview reports `accountExists`; the page shows **Sign in** with the email prefilled and read-only; after sign-in → Accept. |
| 2 | Invitee has no account | Inline sign-up on the invite page (§11.4), confirmed through the token; no second email. |
| 3 | Signed in as a **different** account | 403 on accept. The page says "This invitation is for a***@x.com" and offers **Sign out and continue**. |
| 4 | Opened while in a **Demo Workspace** (anonymous session) | Treated as signed out: "Leave the demo to accept", which signs out and continues the flow. Anonymous accept → 403. |
| 5 | Email is already a Workspace Member (including the inviter or Owner) | `already_member` at creation; nothing is sent. |
| 6 | An open Invitation already exists for that email | `already_invited`; if it has expired, it is re-sent (token rotated). No duplicate rows (partial unique index). |
| 7 | Mixed case / spaces / duplicates in input | Lowercased, trimmed, deduped; invalid formats reported per email. |
| 8 | Link expired | 410 "expired, ask for a new one"; Admins see **Expired** and can Resend. |
| 9 | Invitation cancelled | 410 "cancelled". |
| 10 | Link used twice / clicked again after joining | If the same user is already a Member → redirect to the Workspace (idempotent). Otherwise 410 "already used". |
| 11 | Two accepts at once | Conditional update: exactly one succeeds. |
| 12 | Resend or Copy link | Rotates the token; earlier links die. The UI says so. |
| 13 | Email delivery fails | The Invitation is kept with `last_sent_at` null → "Not delivered"; Resend or Copy link. |
| 14 | Inviter later removed or demoted | The Invitation stays valid (it belongs to the Workspace); any Admin can cancel it. |
| 15 | Account exists but is **unconfirmed** (signed up normally, never confirmed) | `/signup` from the invite returns 409; the page asks them to confirm via their confirmation email, then sign in. *(Known limitation: someone who pre-registers the invitee's address unconfirmed blocks the shortcut but can't hijack the account.)* |
| 16 | New Member expects to see Project work | They can view all Projects (implicit Viewer) but are in no Project's member list or assignee picker until a Project Admin or Workspace Admin adds them. The empty state says so. |
| 17 | Workspace deleted | Invitations cascade-delete; their links → 404. |
| 18 | Member removed later | Their old Invitation is already used; rejoining needs a new Invitation. |
| 19 | Spam / abuse | Admins only, not anonymous; ≤ 20 emails per request; ≤ 50 sends per Workspace per day; Resend ≤ 1/min per Invitation. |
| 20 | Account enumeration | Creating an Invitation never reveals whether an email has an account. Only a **token holder** learns `accountExists`, and only for the address they were sent to. |
| 21 | Invited Role is Admin | Allowed for any Workspace Admin. Ownership never transfers through an Invitation. |
| 22 | Invitee's own "My Workspace" | Still created at sign-up (glossary rule); harmless. After accepting, they land in the inviting Workspace. |

### 11.8 Frontend

- **Workspace settings → Members:** the members table; an **Invite members** dialog (multi-email input that splits on comma, space or newline into chips, a Role select, Send) showing per-email results; a **Pending invitations** list (email, Role, status badge Pending / Expired / Not delivered, invited by, sent at) with **Resend**, **Copy link**, **Cancel**.
- **`/invite/:token`:** loads the preview, then shows one of these states:
  - Invalid / expired / cancelled / used → explanation.
  - Signed out + account exists → sign-in form (email locked).
  - Signed out + no account → name + password form.
  - Signed in with the matching email → **Accept invitation** button.
  - Signed in with a different email or anonymous → explanation + sign out.

  On success: set the current Workspace and open it. The token is kept in `sessionStorage` across the sign-in redirect and cleared afterwards.
- **Demo Workspace:** the Invite button is disabled with the tooltip "Create an account to invite teammates".

### 11.9 MVP scope for Invitations

**In:** everything in §11.1–§11.8.
**Deferred:** a "pending Invitations for my email" inbox on sign-in; shareable multi-use links; inviting straight into a Project with a Project Role; configurable expiry; bulk CSV invite; an Invitation audit trail; private Projects.

**Effort:** ~1.5–2 days on top of the membership slice. Roughly: 0.25d SMTP + domain + confirmation config, 0.5d table + service + routes, 0.5d invite page + sign-in/sign-up wiring, 0.5d Members-page invite UI, 0.25d tests.

### 11.10 Final technology choices

Decided 2026-12-02, after comparing the proposed stack (Supabase Auth · Express + `workspace_invitation` · Node `crypto` · Resend · Mailpit · Nodemailer) with this design. The proposal matches this design on every row. It also settles the one open choice, SMTP vs HTTP API, in favour of SMTP via Nodemailer, which is the better option here. It is adopted, plus four items it didn't mention, marked ➕.

| Need | Choice | Why not the alternatives |
|---|---|---|
| Authentication | **Supabase Auth**: email + password, confirmation on, anonymous sign-in for the demo | Already wired into the DB (`handle_new_user`). Building our own auth or adding Auth0/Clerk would be more code and another vendor for no gain. |
| Invitation management | **Express backend + `workspace_invitation` table** | Supabase `inviteUserByEmail` fails for existing accounts and creates accounts (and Workspaces) before acceptance (§11.2). |
| Secure tokens | **Node `crypto`**: `randomBytes(32)` → base64url; only the `sha256` hash is stored | Signed JWT invite links still need a table to cancel or rotate them, and they make URLs longer. UUIDs aren't designed to be secrets (122 random bits, and the generator isn't guaranteed to be cryptographically secure). No new dependency. |
| Email provider | **Resend** (SMTP), on a verified domain | Supabase's built-in sender only reaches your team's addresses. Postmark, SES and SendGrid need more setup (SES needs sandbox approval) for the same result. |
| Backend email transport | **Nodemailer** over SMTP | The Resend HTTP SDK can't send to Mailpit, so it would need a second local code path. A Supabase Send-Email hook only covers Auth emails. With Nodemailer, switching between environments is just an env-var change. |
| Local email testing | **Mailpit**, bundled with the Supabase CLI stack (expose `smtp_port = 54325`) | MailHog or Ethereal would be another tool to run; Mailpit already starts with `supabase start` and catches Supabase's own emails too. |
| ➕ Supabase Auth's own emails | **Same Resend SMTP** configured in the Supabase dashboard | One provider, one domain, one reputation to look after. |
| ➕ Proof of email ownership | **Email confirmation on**, plus the accept check "confirmed email = invited email" | With confirmation off, anyone can sign up with an address they don't own (Supabase docs), which defeats email-bound links. |
| ➕ New invitee sign-up | **`auth.admin.createUser({ email_confirm: true })`** from the invite page | Avoids a second confirmation email; the invite token already proves the person owns the inbox. |
| ➕ Abuse limits | **`express-rate-limit`** + per-Workspace daily send cap | Small, standard; a CAPTCHA is deferred until abuse is seen. |

**Effort impact:** none; §11.9's estimate already assumed this stack. New backend dependencies: `nodemailer` (+ `@types/nodemailer`) and `express-rate-limit`.
