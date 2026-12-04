# Demo via anonymous-auth Demo Workspaces; backend as the sole authorization layer

Try the demo signs the visitor in as a Supabase anonymous user, making them a **Demo Visitor**, and the backend seeds their own **Demo Workspace** in the real database from the fixtures (fresh IDs, dates shifted to now). From then on the demo runs on the same routes, services, triggers and Insight pipeline as every other Workspace. We chose this because recruiters need a populated, private Workspace in one click, and the old shared in-memory demo leaked data between visitors, lost it on restart, drifted out of date, and re-implemented about 2,000 lines of backend.

The browser now holds the public anon key, so the database is locked down: RLS is enabled on every `public` table with **no policies**, so the `anon` and `authenticated` roles read and write nothing through PostgREST. The Express backend, using the service-role key, is the only thing that touches the database, and every authorization check stays in it (`accessService`, `membershipService`). `requireUser` verifies the Bearer token; `isAnonymous(req)` is the only way code learns the caller is a Demo Visitor.

## Considered Options

- **Keep the in-memory demo, with a store per session.** We had this, and dropped it: every feature had to be built twice, data vanished on redeploy, and it never proved the real backend worked.
- **One shared, pre-seeded demo account.** No isolation (visitors overwrite each other), a public password, and Reset would wipe everyone at once.
- **Write full RLS policies and let the frontend query Supabase directly.** Two authorization layers to keep in sync for no gain while all data access goes through Express. Policies can still be added later; until then, a table with RLS on and no policies is closed.

## Consequences

- **Every new `public` table needs RLS enabled and no client policies**, or the anon key can reach it. The lockdown tests in `backend/test/lockdown.test.ts` check each table.
- **Demo Workspaces have no schema flag.** A Workspace is a Demo Workspace because its owner is an anonymous user. `purge_expired_demo_users` deletes Demo Visitors older than 7 days, with their Workspaces, daily via pg_cron; `purge_workspace_data` backs Reset demo. Both run with `execute` granted only to `service_role`.
- **Demo Visitors' Task changes are not sealed into the Audit Chain**, because purging sealed rows would break the single global chain. Task History is still written, so Insights work as normal.
- **Personas** are global `app_user` rows with no `auth.users` account, shared as Members by every Demo Workspace; they can never sign in.
- Email/password sign-up (Authentication) is added on top of this identity layer, not in place of it.
