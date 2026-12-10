# Database schema

The `public` schema as built by `supabase/migrations/` (last checked against `20261210140000_accept_invitation_atomically.sql`). The migrations are the source of truth; update this file when you add one.

## Access

- **RLS is enabled on every table, with no policies** (`pg_policies` for `public` is empty). The `anon` and `authenticated` roles, which the browser's anon key and user tokens use, keep their default table grants, but with no policy to match, RLS gives them no rows to read and rejects their writes through the REST API.
- `workspace_invitation` and `workspace_invitation_send` go further: all privileges are revoked from `anon` and `authenticated`, so their REST requests are refused (401 or 403), and `service_role` is granted select, insert, update (`workspace_invitation` only) and delete.
- The backend uses the **service-role key**, which bypasses RLS. All authorization happens in the backend (see [ADR-0002](../../docs/adr/0002-demo-via-anonymous-auth-demo-workspaces.md)).
- A new table must have RLS enabled and no client policies. `backend/test/lockdown.test.ts` checks a hand-written list of tables, not every table, so add the new table to its `tables` list.

## Enums

| Type | Values |
| --- | --- |
| `role_type` | `admin`, `editor`, `viewer` |
| `status_type` | `to_do`, `in_progress`, `waiting`, `blocked`, `done` |
| `priority_level` | `low`, `medium`, `high`, `critical` |
| `state_type` | `active`, `waiting`, `done` (unused) |

## Tables

Every table has `id uuid` primary key, default `gen_random_uuid()`. "→" is a foreign key; no cascade unless stated.

| Table | Columns | Constraints and notes |
| --- | --- | --- |
| `app_user` | `name text` not null, `email text` (nullable), `job_role_id text` | `email` unique. One row per `auth.users` row, created by `handle_new_user`; no FK to `auth.users`. Demo Visitors have no email. Personas are rows with no `auth.users` account. |
| `workspace` | `name text` not null, `owner_user_id` → `app_user` not null, `created_at` | `one_workspace_per_user`: unique `owner_user_id`. No demo flag: a Workspace whose Workspace Owner is a Supabase anonymous user is a Demo Workspace. |
| `workspace_members` | `workspace_id` → `workspace` (cascade), `user_id` → `app_user` (cascade), `role role_type` default `viewer`, `created_at` | Unique (`workspace_id`, `user_id`). |
| `workspace_invitation` | `workspace_id` → `workspace` (cascade), `email text` (lowercased, trimmed; check constraint), `role role_type` default `editor`, `token_hash text` unique, `invited_by` → `app_user`, `created_at`, `expires_at` default now() + 7 days, `last_sent_at` (null = not delivered), `send_count` default 0, `accepted_by` → `app_user`, `accepted_at`, `cancelled_at`, `token_sealed text`, `resend_claimed_at` | Invitations. `token_hash` is the sha256 of a 32-byte random token; the raw token is never stored in the clear: `token_sealed` holds it AES-256-GCM encrypted (key `INVITATION_TOKEN_KEY`, else derived from the service-role key) so Copy link can return the emailed link. One open (not accepted, not cancelled) row per (`workspace_id`, `email`): partial unique index `workspace_invitation_one_open_per_email`; an expired Invitation is still open. RLS on, no policies, and no privileges for `anon` or `authenticated` (see Access); status (pending / expired / not_delivered while open, accepted, cancelled) is derived. `resend_claimed_at` holds the one-a-minute Resend cooldown, so `last_sent_at` records only emails the provider took. Only the backend reads or writes it. |
| `workspace_invitation_send` | `id bigint` identity (not a uuid), `workspace_id` → `workspace` (cascade), `sent_at` | One row per Invitation email attempted, refused ones included; the daily cap of 50 per Workspace counts the last 24 hours of these. RLS on, no policies. |
| `project` | `name text` not null, `workspace_id` → `workspace`, `created_by` → `app_user`, `description text`, `created_at`, `is_deleted bool` default false, `deleted_at` | Unique (`workspace_id`, `name`) among non-deleted Projects. |
| `project_members` | `project_id` → `project` (cascade), `user_id` → `app_user`, `role role_type` default `viewer` | Unique (`project_id`, `user_id`). A Project Member must be a Member of the Project's Workspace (trigger). |
| `section` | `project_id` → `project` (cascade), `name text` not null, `position int` (NULL once soft-deleted), `description text`, `created_at`, `is_deleted`, `deleted_at` | Unique (`project_id`, `name`) among non-deleted; unique (`project_id`, `position`), deferred. |
| `task` | `title text` not null, `description`, `project_id` → `project` (cascade), `section_id` → `section`, `parent_task_id` → `task` (set null), `delay_cause_id` → `delay_cause`, `status status_type` default `to_do`, `priority priority_level` not null, `risk_score int` default 0, `start_date`, `due_date`, `position int` (NULL once soft-deleted), `created_by` → `app_user`, `updated_by` → `app_user` not null, `created_at`, `updated_at` not null default now(), `version int` not null default 1, `is_deleted`, `deleted_at` | (`section_id`, `project_id`) → `section` (restrict), so a Task's Section is in its Project. Unique (`project_id`, `title`) among non-deleted; unique (`section_id`, `position`), deferred. `risk_score` is unused by the app. |
| `task_assignees` | `task_id` → `task` (cascade), `user_id` → `app_user` | Unique (`task_id`, `user_id`). An Assignee must be a Project Member (trigger). |
| `task_dependencies` | `blocking_task_id` → `task`, `blocked_task_id` → `task`, `created_at` | Unique pair; check: both set and different. Created through `create_task_dependency`. |
| `task_comments` | `task_id` → `task` (cascade), `user_id` → `app_user`, `comment text` not null, `created_at`, `updated_at` | |
| `task_history` | `task_id` (**no FK**), `user_id` → `app_user`, `actor_id` → `app_user` not null, `event_type text` not null, `task_snapshot jsonb`, `created_at` | Task History. Written only by `log_task_history`. `event_type`: `created`, `updated`, `deleted`. |
| `assignee_event` | `task_id` → `task`, `project_id` → `project`, `user_id` → `app_user`, `actor_id` → `app_user` not null, `event_type text` not null, `from_value`, `to_value`, `created_at` | Assignee changes, written only by `log_task_assignee_change`. `event_type`: `assignee_added`, `assignee_removed`. Replaces `workflow_event` (dropped); its primary key and FKs keep the old `workflow_event_*` names. |
| `cryptographic_audit_log` | `task_history_id` → `task_history`, `prev_hash text` not null, `curr_hash text` not null, `created_at` | The Audit Chain: one global chain. `prev_hash` is unique, so simultaneous seals can't fork it. Demo Visitors' changes are never sealed. |
| `project_insights` | `project_id` → `project`, `insight_type text` not null, `entity_type`, `entity_id uuid`, `score numeric`, `metrics jsonb`, `narrative text`, `computed_at` default now() | Stored Insights; recomputed on read when missing, 15 minutes old, or older than a `task_history` or `assignee_event` row in the Project. `metrics` holds the measures, the `threshold`, the `method` (`iqr` or `isolation_forest`), the `sampleSize` and the `baselines` (each measure's median). |
| `delay_cause` | `name text` | `name` unique. |

## Triggers

| Table | Trigger | Function | What it does |
| --- | --- | --- | --- |
| `auth.users` | `on_auth_user_created` (after insert) | `handle_new_user` | Creates the `app_user` row, a "My Workspace" Workspace and the Workspace Owner's Admin membership. Name: metadata `name`, else the email's local part, else `Guest`; empty strings count as missing. |
| `task` | `task_history_trigger` (after insert, update) | `log_task_history` | Writes a `task_history` row: `created`, `updated`, or `deleted` on a soft delete, whose snapshot keeps the position the Task held. |
| `task` | `task_delete_trigger` (after delete) | `log_task_history` | Writes a `deleted` row on a hard delete. |
| `task` | `set_task_position_trigger` (before insert) | `set_task_position` | Appends the Task to its Section. |
| `task` | `release_task_position_trigger` (before soft delete) | `release_task_position` | Clears the deleted Task's position so siblings can take it. |
| `task` | `compact_task_positions_trigger` (after soft delete) | `compact_task_positions` | Closes the position gap. |
| `task_assignees` | `task_assignee_change_trigger` (after insert, delete) | `log_task_assignee_change` | Writes an `assignee_event` row; `actor_id` is the Task's `updated_by`. |
| `task_assignees` | `task_assignee_project_check` (before insert, update) | `check_task_assignee_project` | Rejects Assignees who aren't Project Members. |
| `project_members` | `project_member_workspace_check` (before insert, update) | `check_project_member_workspace` | Rejects users who aren't Workspace Members. |
| `project` | `project_soft_delete_trigger` (after soft delete) | `soft_delete_project_cascade` | Soft-deletes the Project's Sections and Tasks. |
| `section` | `set_section_position_trigger` (before insert) | `set_section_position` | Appends the Section to its Project. |
| `section` | `release_section_position_trigger` (before soft delete) | `release_section_position` | Clears the deleted Section's position so siblings can take it. |
| `section` | `section_soft_delete_cleanup` (after soft delete) | `detach_tasks_on_section_delete` | Moves its Tasks to unsectioned. |
| `section` | `compact_section_positions_trigger` (after soft delete) | `compact_section_positions` | Closes the position gap. |

## Functions called by the backend

| Function | Notes |
| --- | --- |
| `create_task_dependency(p_blocking_task_id, p_blocked_task_id, p_user_id) returns json` | Security definer. Rejects self-dependencies (`P0001`), missing Tasks (`P0002`), Tasks in different Projects (`P0003`), loops (`P0004`) and duplicates (`P0005`). Locks the Project row so concurrent inserts can't form a loop. |
| `create_project(p_name, p_description, p_workspace_id, p_user_id) returns project` | `execute` for `service_role` only. Inserts the Project and its creator's Admin `project_members` row in one transaction. |
| `reserve_invitation_sends(p_workspace_id, p_count, p_limit, p_now) returns boolean` | `execute` for `service_role` only. Logs `p_count` sends unless that would pass `p_limit` in 24 hours. An advisory lock per Workspace stops concurrent requests passing the cap together. |
| `accept_workspace_invitation(p_invitation_id, p_user_id, p_now) returns boolean` | `execute` for `service_role` only. Locks the Invitation, marks it accepted and adds the Workspace membership (keeping an existing Role) in one transaction. True again for the same user while they are still a Member. The backend checks the user's confirmed email first. |
| `purge_workspace_data(p_workspace_id uuid) returns void` | Security definer; `execute` for `service_role` only. Deletes everything under the Workspace's Projects, soft-deleted ones included: Dependencies, Assignees, `assignee_event`, audit rows, `task_history` (before and after deleting Tasks, since the delete trigger writes new rows), Tasks, `project_insights`, Sections, Projects. Keeps the `workspace` row and `workspace_members`. Used by Reset demo and the expiry purge. |
| `purge_expired_demo_users(p_max_age interval default '7 days') returns integer` | Security definer; `execute` for `service_role` only. For each anonymous `auth.users` row older than `p_max_age`: purges and deletes their Workspace, then their remaining memberships, `app_user` and `auth.users` rows. Returns how many users it removed. A failure for one user raises a warning and skips that user. |

`rls_auto_enable()` is an event-trigger function that enables RLS on new `public` tables; the migrations don't register an event trigger for it.

## Scheduled jobs (pg_cron)

| Job | Schedule | Command |
| --- | --- | --- |
| `purge-expired-demo-users` | `17 3 * * *` (daily, 03:17 UTC) | `select public.purge_expired_demo_users()` |

## Seed data in migrations

`20261204130000_demo_personas_and_purge_cron.sql` inserts the five Personas into `app_user` (fixed IDs, `@example.invalid` emails, no `auth.users` rows). The seed service gives them their Workspace Roles in each Demo Workspace.
