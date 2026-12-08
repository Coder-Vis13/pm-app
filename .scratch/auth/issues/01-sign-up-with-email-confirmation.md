# 01: Sign up with email and password, confirmed by email (locally)

**What to build:** A visitor opens `/signup`, enters name, email and password, and sees a "check your email" screen. The confirmation email arrives in local Mailpit; its link confirms the account and brings them back to the app's frontend, after which they can sign in. Their name (from sign-up) is what the app shows for them (Members lists, Assignee pickers). Spec: Implementation Phases → 1. Authentication; User Stories 27, 28, 29, 34; Implementation Decisions → Authentication.

- Sign-up passes the name as signup metadata so the existing signup trigger uses it (it already falls back to the email's local part, then "Guest"). The trigger already creates the `app_user`, a "My Workspace" and an Admin membership; nothing new on the backend.
- **Already-registered email:** with confirmation on, Supabase doesn't return an error for an existing address; it returns a user with no identities. Detect that and show a clear "an account with this email already exists, sign in instead" error (linking to `/login`, which ticket 02 adds; a plain link is fine until then).
- Other errors (weak password, invalid email, rate limit) are shown inline; the form never fails silently. Submitting is ignored while a request is in flight.
- Local Supabase config: email confirmation on; Mailpit's SMTP port exposed (the spec reserves 54325 for the backend's mailer later). The Site URL / redirect allow-list must point at the local frontend's real dev URL, so the confirmation link lands on the app, not a dead port.
- The page uses the existing UI components and the landing page's visual language; minimalist, no marketing.
- `/signup` is a public top-level route.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] API test: a user created with email + password + name (helper beside the existing registered-user helper) has their token accepted, isn't treated as a Demo Visitor (`/api/demo/*` → 403), and has a Workspace they own
- [x] API test: that user's name, as seen through the API (e.g. the Workspace's Members), is the name given at sign-up; without a name it falls back to the email's local part
- [ ] Full backend suite still passes with email confirmation on locally (tests create users already confirmed)
- [x] Manual: sign up → "check your email" → confirmation email in Mailpit → link confirms and lands on the local frontend
- [x] Manual: signing up again with the same email shows the "already registered" error
- [x] Manual: a weak or invalid input shows a clear inline error

## Comments

- 2026-12-08: Done on `feature/auth`. Full backend suite: 131/132; the one failure (demo.test.ts "seeded Project's Health is no worse than before ticket 24": 6 overdue Tasks) is pre-existing on `main` and untouched by this ticket, so that box stays unticked. Deviations: local redirect allow-list accepts any localhost port; the confirmation link signs the user in and lands on `/app`; an expired/invalid link is shown on `/signup`.
