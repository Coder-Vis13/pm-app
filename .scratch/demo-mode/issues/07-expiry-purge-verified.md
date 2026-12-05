# 07: Expiry purge verified end-to-end

**What to build:** Confidence that the nightly expiry removes a guest and **everything** they own, leaves nothing orphaned, never touches real users or personas, and that a guest returning after purge gets a clean 4xx instead of a 500. The database functions and cron job already exist (spec §5.5, §5.7); this ticket proves them through the harness and fixes any app code that mishandles a purged user (DM-17, DM-18; edge cases 8, 14).

Schema facts that shape the checks (live schema, 2026-12-04):
- All foreign keys in `public` are validated, so a successful purge cannot leave a broken constraint. The real risks are (a) rows with **no FK** that get orphaned, and (b) the delete **failing** because a non-cascading FK still references the guest.
- `task_history.task_id` has no FK, and the Task delete trigger writes a `deleted` history row per hard-deleted Task. These are the rows most likely to be orphaned.
- `app_user` is referenced by non-cascading FKs from `workspace.owner_user_id`, `project.created_by`, `project_members.user_id`, `task.created_by/updated_by`, `task_assignees.user_id`, `task_comments.user_id`, `task_history.actor_id/user_id` and `assignee_event.actor_id/user_id`. Any such row left behind would block deleting the guest's `app_user`.

Tests drive the guest through the API (setup, Task/Subtask edits, Assignee changes, Dependencies, a comment, an Insights read), then call `purge_expired_demo_users` with a short `p_max_age`. Leftover-row checks are test-only reads with the service-role client.

**Blocked by:** 05

**Status:** done

- [x] The function returns the number of guests removed, and the guest's `auth.users`, `app_user`, `workspace` and `workspace_members` rows are gone
- [x] No rows remain for the guest's former Project/Task IDs in `project`, `project_members`, `section`, `task`, `task_assignees`, `task_dependencies`, `task_comments`, `assignee_event`, `project_insights`, or `task_history` (incl. trigger-written `deleted` rows)
- [x] No row anywhere in `public` still references the guest's user ID (the `app_user` FK columns listed above)
- [x] The five persona `app_user` rows remain, and their memberships in other Workspaces are intact
- [x] A non-anonymous user's Workspace, Projects, Tasks and history are unchanged; an anonymous user younger than `p_max_age` is not purged
- [x] The audit chain stays valid after the purge
- [x] If purging one guest fails, the function warns, skips that guest, and still purges the others
- [x] A still-valid access token of a purged guest gets 4xx (not 500) on `POST /api/demo/workspace`, `GET` workspaces and a former Project route

## Comments

- 2026-12-04: Covered by `backend/test/purge.test.ts` (commits 6245d61..cf9fc8c on `feature/sandbox-demo`, incl. code-review fixes); full backend suite 84/84. Notes:
  - Tests backdate their own guests' `auth.users.created_at` rather than using a short `p_max_age`, so parallel test files' fresh guests are never purged. Separate tests check `p_max_age` is respected (2-day guest vs '1 day'/'3 days'), the 7-day default (8 vs 6 days) and that the `purge-expired-demo-users` cron job is scheduled daily.
  - "No row references the guest" reads every FK into `app_user` from `pg_constraint` (12 columns: the ticket's 11 + `workspace_members.user_id`).
  - The purge runs through `psql` as the DB superuser (`test/support/sql.ts`); tests now need `psql` on PATH and a local `SUPABASE_DB_URL` (documented in `backend/README.md`).
  - Defect fixed: a purged guest's still-valid token got 404 on `POST /api/demo/workspace` and 200 `[]` on `GET /api/workspaces`; `requireAccount` in `workspaceService.ts` now returns 401 so the frontend signs out. No migration needed: no FK blocked the purge.
  - Not tested: a purged user whose own history was sealed. Guests never write audit rows (§5.8), so the case can't arise today.
