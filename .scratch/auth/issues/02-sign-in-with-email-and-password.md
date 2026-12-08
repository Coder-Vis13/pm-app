# 02: Sign in with email and password

**What to build:** A returning user opens `/login`, enters email and password, and lands in `/app` in their Workspace. The session survives reloads. Anyone with a real (non-anonymous) session who opens `/`, `/login` or `/signup` is sent straight to `/app`. Spec: User Stories 30, 31, 34, 89; Landing page and routing → Frontend functions (guards).

- Reuses the auth page layout from ticket 01; `/signup` and `/login` link to each other.
- Clear, distinct errors: wrong email or password; email not yet confirmed (tell them to check their inbox). Network or other failures show a generic retryable error. Submitting is ignored while a request is in flight.
- `RedirectIfSignedIn` guard on `/`, `/login`, `/signup`: a **real** session → `/app`. An anonymous (demo) session is **not** redirected, so the landing page can still offer "Continue your demo" (ticket 04 handles demo → sign in/up).
- Navigate to `/app` only once the new session has reached the session provider, so `RequireSession` doesn't bounce the user back (same pattern the landing page uses for the demo).
- `/login` is a public top-level route.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Manual: a confirmed user signs in and lands in `/app` with their Workspace and name
- [ ] Manual: wrong password → clear error; unconfirmed email → "confirm your email" error
- [ ] Manual: reload in `/app` keeps the user signed in
- [ ] Manual: with a real session, opening `/`, `/login` or `/signup` redirects to `/app`
- [ ] Manual: with a demo session, `/` still shows the landing page with "Continue your demo"
