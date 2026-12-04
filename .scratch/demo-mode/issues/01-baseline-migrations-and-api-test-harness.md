# 01: Baseline migrations & API test harness

**What to build:** A developer can start a local Supabase stack built only from the committed migrations and run an HTTP-level test suite against the real app. This is the setup work every later ticket's tests depend on (spec `docs/features/demo-mode/spec.md` §5.7, §10).

- Record the existing Project-Admin backfill migration as applied in the remote history, then pull the live schema into the migrations folder, so the hand-applied changes (nullable `app_user.email` and the `handle_new_user` name chain, RLS lockdown, `purge_workspace_data`, `purge_expired_demo_users`, `pg_cron`) exist locally.
- Add the data a schema pull leaves out: the five persona `app_user` rows (`@example.invalid` emails) and the `purge-expired-demo-users` cron job.
- A test harness that runs the app over HTTP against the local stack, with helpers to create anonymous users and admin-created (non-anonymous) users and get their access tokens. Each test creates its own users. The repo has no runnable tests yet, so this is its first real harness.
- Human step: confirm in the Supabase dashboard that anonymous sign-ins are enabled and asymmetric JWT signing keys are active.

From now on, schema changes go through migrations. Direct SQL against the live database is for read-only checks only.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Remote migration history lists the backfill migration as applied; the pull neither conflicts with nor duplicates it
- [ ] A fresh local stack has: nullable `app_user.email` and the `'Guest'` name fallback, 0 policies in `public`, both purge functions executable by `service_role` only, `pg_cron` installed, the daily purge job, and the five personas
- [ ] A local anonymous sign-in succeeds and creates an `app_user` named "Guest" with a "My Workspace" it owns
- [ ] One command runs the test suite; a smoke test (`GET /health` → 200) passes
- [ ] Harness helpers create an anonymous user and an admin-created user and return usable access tokens
- [ ] Dashboard settings confirmed (noted in the ticket's Comments)
