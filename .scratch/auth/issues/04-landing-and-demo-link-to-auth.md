# 04: Landing page and demo connect to the auth pages

**What to build:** Every path between the demo and real accounts works. The landing page offers **Sign up** and **Sign in** alongside **Try the demo**; the demo banner offers **Create account**; the auth pages offer "or try the demo". Spec: User Stories 24, 86, 87; Landing page and routing → By session; Demo Workspaces → Frontend.

- **Landing page:** Sign up and Sign in sit with Try the demo (Try the demo stays the most prominent). With no session, all three show. With a demo session, "Continue your demo" replaces Try the demo, and choosing Sign up or Sign in **signs out of the demo first**, then opens the page. (A real session never sees the landing page: ticket 02's guard.)
- **Demo banner:** adds **Create account** (MVP: signs out of the demo and opens `/signup`). The demo data is not carried over (upgrading a Demo Workspace is out of scope).
- **Auth pages:** a secondary "or try the demo" link on `/login` and `/signup` that starts the demo the same way the landing page does (anonymous sign-in → setup → `/app` at the seeded Project), with the same "Setting up…" state, double-click protection and retry on error. Share the demo-start flow rather than copying it.
- Signing out of the demo before opening an auth page must not leave the guard thinking a session still exists (no bounce back to `/app`).

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] Manual: no session → landing shows Try the demo, Sign up, Sign in; each works
- [ ] Manual: demo session → landing shows Continue your demo, Sign up, Sign in; Sign up/Sign in end the demo session and open the page
- [ ] Manual: Create account in the demo banner ends the demo and opens `/signup`
- [ ] Manual: "or try the demo" on `/login` and `/signup` lands in a seeded Demo Workspace; a failure shows an error and Retry
