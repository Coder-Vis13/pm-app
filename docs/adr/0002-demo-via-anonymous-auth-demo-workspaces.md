# Demo via anonymous-auth Demo Workspaces; backend as the sole authorization layer

Try the demo signs the Demo Visitor in as a Supabase anonymous user, and the backend seeds their own **Demo Workspace** in the real database from the fixtures. From then on the demo runs on the same routes, services, triggers and Insight pipeline as every other Workspace. We chose this because recruiters need a populated, private Workspace in one click, and the old shared in-memory demo leaked data between Demo Visitors, lost it on restart, and duplicated about 1,500 lines of backend.

Because the browser now holds the public anon key, the Express backend (service-role key) is the only authorization layer, and the database is closed to everything else: every `public` table has RLS enabled with **no policies**. The `anon` and `authenticated` roles keep their default table grants, but with no policy to match, RLS gives them no rows to read and rejects their writes through the REST API.

## Considered Options

- **Keep the in-memory demo, with a store per session.** We had this, and dropped it: every feature had to be built twice, data vanished on redeploy, and it never proved the real backend worked.
- **One shared, pre-seeded demo account.** No isolation (Demo Visitors overwrite each other), a public password, and Reset demo would wipe everyone at once.
- **Write full RLS policies and let the frontend query Supabase directly.** Two authorization layers to keep in sync for no gain while all data access goes through Express. Policies can still be added later.

## Consequences

- **Every new `public` table needs RLS enabled and no client policies**, or the anon key can reach it. The lockdown tests check a hand-written list of tables, not every table, so add each new table to that list.
- **Demo Workspaces have no schema flag.** A Workspace is a Demo Workspace because its Workspace Owner is a Supabase anonymous user; Demo Visitors are purged, with their Workspaces, after 7 days.
- **Demo Visitors' Task changes are not sealed into the Audit Chain**, because purging sealed rows would break the single global chain. Task History is still written, so Insights work as normal.
- **Personas** are Members shared by every Demo Workspace, with no sign-in account.
- Email/password sign-up is added on top of this identity layer, not in place of it.
