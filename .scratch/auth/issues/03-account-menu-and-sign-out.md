# 03: Account menu with Sign out (real users only)

**What to build:** A signed-in real user sees who they are in the sidebar footer (name and email) and can **Sign out**, which ends the session and returns them to the landing page `/`, with no previous user's data left in the cache. Spec: User Stories 29, 32, 90.

- Name and email come from the current session (no new backend endpoint needed); the name falls back the same way the signup trigger does.
- Sign out reuses the existing sign-out helper; the session provider already clears the query cache on sign-out. After sign-out the user is on `/`, not left on a blank `/app`.
- **Demo Visitors (anonymous sessions) get no account menu and no Sign out** (owner decision, 2026-12-08). The demo banner is their way out (Create account, ticket 04).
- Fits the existing sidebar's look, including the collapsed sidebar state.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] Manual: a real user sees their name and email in the sidebar footer
- [ ] Manual: Sign out returns to `/`; reopening `/app` redirects to `/`; signing in as someone else shows none of the previous user's data
- [ ] Manual: a Demo Visitor sees no account menu or Sign out
