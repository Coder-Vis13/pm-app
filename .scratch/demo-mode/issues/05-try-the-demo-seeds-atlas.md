# 05: Try the demo seeds Atlas Mobile Launch

**What to build:** Clicking **Try the demo** lands the visitor on a populated **Atlas Mobile Launch** overview, with Insights filling in, inside a Workspace named "Northstar Product Studio", with dates that look current whatever day they arrive (spec §5.3, §5.4, §5.6; DM-5–7, DM-9–13).

- `POST /api/demo/workspace`, anonymous callers only (otherwise 403). It seeds the caller's Workspace only if the Workspace has no Project rows at all, **including soft-deleted ones**; otherwise it does nothing. Returns `{ workspaceId, projectId }`: Atlas, else the oldest remaining non-deleted Project, else `null`. At most one seed per Workspace at a time (per-Workspace lock, shared with reset in 06).
- A demo seed service that takes `now` as input (deterministic tests):
  - The fixture file exposes a pure factory returning a fresh copy and owns the demo-user ID constant. Fixture content is unchanged.
  - Atlas only, with its Project Members, Sections, Tasks/Subtasks, Assignees, Dependencies, and curated Task History / assignee events.
  - Fresh IDs remapped consistently across every foreign key. The fixture demo user is mapped onto the caller. Persona IDs are kept.
  - Time shift by whole weeks, rounded down, from the fixed anchor `2026-09-25T09:00:00Z`. No weekend snapping.
  - Upsert the five personas' Workspace memberships with their Roles (Priya admin; Mateo, Jordan, Lina editor; Noah viewer with no Atlas Role), and rename the Workspace to the fixture's Workspace name (read from the fixture).
  - Insert in FK order keeping fixture positions. Replace the trigger-generated history with the curated history. Triggers are not disabled.
  - No Insight computation (04 computes on first read).
  - On failure, purge the Workspace's data and return 500.
- Frontend: `startDemo()` reuses an existing anonymous session (so Retry doesn't create another user), calls setup, and opens `/app` on the returned Project. The button shows "Setting up your demo workspace…" and ignores clicks; on failure it shows an error with **Retry**.
- Small fix: the Project overview breadcrumb shows the Workspace name, read from the cached workspaces query.

**Blocked by:** 02, 04

**Status:** done

- [x] Setup returns IDs; a second call is a no-op returning the same IDs; concurrent setup calls seed exactly once
- [x] Non-anonymous caller → 403
- [x] Seeded content: 1 Project (Atlas), 4 Sections, 16 Tasks and Atlas's Dependencies; no Website Redesign / Internal Operations data; My Tasks is non-empty
- [x] `GET /api/workspaces/:id` returns the fixture's Workspace name
- [x] All history and created timestamps are ≤ now and keep the fixture's weekday and time of day; at least one open Due Date is in the past and one in the future; Health is populated
- [x] No `project_insights` rows right after setup; the first Insights `GET` returns a non-empty list
- [x] Five personas are Workspace Members with the Roles above; the fifth has no Atlas Role; the visitor can add the fifth persona to Atlas with a Role and remove them
- [x] After Atlas is deleted, repeating setup doesn't re-create it
- [x] Manual: incognito → Try the demo → Atlas overview with Insights in ~2 s; working and error/Retry states; "Northstar Product Studio" on the Home header and the overview breadcrumb; two incognito windows are isolated

## Comments

- 2026-12-04: Automated criteria are covered by `backend/test/demo.test.ts` (13 tests, all passing). Commits a370eb3..274efff on `feature/sandbox-demo` include the code-review fixes. Notes:
  - The per-Workspace lock and the pending-purge retry are kept in memory. They assume a single backend instance. Ticket 06's reset belongs in `demoSeedService.ts` and should use the same `withWorkspaceLock`.
  - Manual check passed (2026-12-04). Setup was 4–5 s end to end; running independent writes together cut setup from ~3.0 s to ~2.0 s against hosted Supabase. A single database function could make it ~0.3 s if needed.
  - Unrelated: the audit-chain test fails on the shared local DB (forked chain); `supabase db reset` clears it.
