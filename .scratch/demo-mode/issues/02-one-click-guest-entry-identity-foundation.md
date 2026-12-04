# 02: One-click guest entry into a private Workspace (Identity Foundation)

**What to build:** A visitor opens `/`, clicks **Try the demo — no sign-up**, is signed in as a Supabase anonymous user, and lands at `/app` in their own private Workspace. It is still empty ("My Workspace"); seeding comes in 05. Every API call is authenticated by a verified Supabase access token instead of the `X-User-Id` header (spec §5.1, §5.2; DM-1–4, DM-8, DM-14, DM-20, DM-21).

- Backend: `requireUser` verifies the Bearer token locally (JWKS), sets the user ID and whether the caller is anonymous. A new `isAnonymous(req)` helper is the only way code learns this. The `X-User-Id` path is removed. `/health` stays public.
- Frontend: Supabase client, an auth provider exposing `{ session, isAnonymous }`, the Bearer header on every API request, sign-out → `/` on 401, and the one-line fix so backend error messages (`data.error`) show instead of axios's generic text.
- Routing at the top level only: `/` landing page, `/app/*` behind a session guard, unknown paths → `/`, and an SPA fallback rewrite on the static host. In-app navigation stays state-based, but it accepts an optional initial Project ID from router state.
- Landing page: one screen; app name, one-line description, three feature lines, source-repo link, the Try button with helper text. With an anonymous session it shows **Continue your demo**, which only navigates to `/app`. On mount it pings `/health` in the background. No Sign up / Sign in yet.

Note: the old in-memory demo may stop working once `X-User-Id` is gone. That is accepted on this branch; it is deleted in 08.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] No token, a forged token, or an expired token → 401 on any `/api/*` route; `X-User-Id` alone → 401; a valid anonymous token → 200
- [ ] `/health` needs no token
- [ ] An anon-key-only REST request to the database returns no rows (DM-21)
- [ ] Isolation: visitor B gets 403/404 on visitor A's Project, Task and Workspace (DM-8)
- [ ] Manual: incognito → `/` → Try the demo → `/app` with the visitor's own Workspace; reload keeps the session; returning shows Continue your demo
- [ ] Manual: `/app` without a session redirects to `/`; refreshing on `/app` works; an unknown path redirects to `/`
- [ ] Manual: a backend 4xx shows its real message, not "Request failed with status code …"
