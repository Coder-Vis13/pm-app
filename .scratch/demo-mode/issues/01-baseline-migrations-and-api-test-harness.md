# 01: Baseline migrations & API test harness

**What to build:** A developer can start a local Supabase stack built only from the committed migrations and run an HTTP-level test suite against the real app. This is the setup work every later ticket's tests depend on (spec `docs/features/demo-mode/spec.md` §5.7, §10).

- Record the existing Project-Admin backfill migration as applied in the remote history, then pull the live schema into the migrations folder, so the hand-applied changes (nullable `app_user.email` and the `handle_new_user` name chain, RLS lockdown, `purge_workspace_data`, `purge_expired_demo_users`, `pg_cron`) exist locally.
- Add the data a schema pull leaves out: the five persona `app_user` rows (`@example.invalid` emails) and the `purge-expired-demo-users` cron job.
- A test harness that runs the app over HTTP against the local stack, with helpers to create anonymous users and admin-created (non-anonymous) users and get their access tokens. Each test creates its own users. The repo has no runnable tests yet, so this is its first real harness.
- Human step: confirm in the Supabase dashboard that anonymous sign-ins are enabled and asymmetric JWT signing keys are active.

From now on, schema changes go through migrations. Direct SQL against the live database is for read-only checks only.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Remote migration history lists the backfill migration as applied; the pull neither conflicts with nor duplicates it
- [x] A fresh local stack has: nullable `app_user.email` and the `'Guest'` name fallback, 0 policies in `public`, both purge functions executable by `service_role` only, `pg_cron` installed, the daily purge job, and the five personas
- [x] A local anonymous sign-in succeeds and creates an `app_user` named "Guest" with a "My Workspace" it owns
- [x] One command runs the test suite; a smoke test (`GET /health` → 200) passes
- [x] Harness helpers create an anonymous user and an admin-created user and return usable access tokens
- [x] Dashboard settings confirmed (noted in the ticket's Comments)

## Comments

Dashboard settings confirmed by owner on 2026-12-04: anonymous sign-ins enabled, asymmetric JWT signing keys active.

Local-replay fixes to the pull: removed 7 `storage.buckets` triggers from `20261204124242_remote_schema.sql` (platform-managed storage objects absent from the local storage image; the migration is already applied remotely, so this only affects local replays), and added `20261204130100_restrict_purge_functions.sql` because the pull dropped the purge functions' `service_role`-only grants. Personas and the cron job are in `20261204130000_demo_personas_and_purge_cron.sql`.
