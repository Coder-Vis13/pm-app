# 02: Sign in with email and password

**What to build:** A returning user opens `/login`, enters email and password, and lands in `/app` in their Workspace. The session survives reloads. Anyone with a real (non-anonymous) session who opens `/`, `/login` or `/signup` is sent straight to `/app`. Spec: User Stories 30, 31, 34, 89; Landing page and routing → Frontend functions (guards).

- Reuses the auth page layout from ticket 01; `/signup` and `/login` link to each other.
- Clear, distinct errors: wrong email or password; email not yet confirmed (tell them to check their inbox). Network or other failures show a generic retryable error. Submitting is ignored while a request is in flight.
- `RedirectIfSignedIn` guard on `/`, `/login`, `/signup`: a **real** session → `/app`. An anonymous (demo) session is **not** redirected, so the landing page can still offer "Continue your demo" (ticket 04 handles demo → sign in/up).
- Navigate to `/app` only once the new session has reached the session provider, so `RequireSession` doesn't bounce the user back (same pattern the landing page uses for the demo).
- `/login` is a public top-level route.

**Blocked by:** 01

**Status:** done

- [x] Manual: a confirmed user signs in and lands in `/app` with their Workspace and name
- [x] Manual: wrong password → clear error; unconfirmed email → "confirm your email" error
- [x] Manual: reload in `/app` keeps the user signed in
- [x] Manual: with a real session, opening `/`, `/login` or `/signup` redirects to `/app`
- [x] Manual: with a demo session, `/` still shows the landing page with "Continue your demo"

## Comments

- 2026-12-08: Implemented and review fixes applied on `feature/auth`. Frontend tests 126/126, build and lint pass. Local Supabase returns `invalid_credentials` and `email_not_confirmed` as the page expects. The five manual checks have not been run (browser extension not connected). Deviations: the guard, not the page, navigates after sign-in; sign-in rate limits show the generic retry error. Left as is: the public pages render nothing until the initial session is known, which also delays the landing page's health ping.
- 2026-12-08: Owner ran the five manual checks against the local stack; all passed. Done.
