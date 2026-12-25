# 01: Back and refresh keep your place

**What to build:** Every screen in the signed-in app has its own address, so the browser's Back and Forward buttons move between screens and a refresh stays on the same one.

Found on the live app (2026-12-25): every screen is at `/app`. Pressing Back from Members leaves the app for the landing page, and a refresh on any screen opens Home.

- Home, My Tasks, Members, each Project and each Section get an address under `/app`. `/app` itself stays Home.
- The address is the single source of truth for which screen is open. Don't keep a second copy in state that can disagree with it.
- Starting the demo and Reset demo still open the Atlas project overview, and accepting an Invitation still opens the right place.
- An address for a Project or Section that doesn't exist, or that the user can't see, shows Home or a clear message, never a blank page or an endless loading state.
- An address in a Workspace other than the current one either opens in that Workspace or is treated as not found. It never shows a Project under the wrong Workspace's name.

Out of scope: an address for an open Task, for the Status tabs, or for the landing, sign-in and Invitation pages.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Home, My Tasks, Members, a Project and a Section each have their own address
- [x] Back and Forward move between the screens visited, and Back from the first screen leaves the app as usual
- [x] Refreshing on each of those screens stays on it, on the live static host as well as locally
- [x] Starting the demo, Reset demo and accepting an Invitation still land where they do today
- [x] Unknown, deleted or forbidden addresses show Home or a clear message
- [x] Opening an address while signed out still leads to the public pages, with no error
- [x] Tests cover turning an address into a screen and back, including bad addresses
- [x] `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass in the frontend

## Comments

2026-12-25: Built and code-reviewed on `feature/back-and-refresh`, not merged to `main`. Browser checks ran in headless Chrome against fake backends, not the real backend or the live site. Open: refresh on each screen on the live app after deploy (the host already answers deep addresses with the app). Known limit: after deleting the Project or Section you're on, one Back can appear to do nothing.

2026-12-25: Merged to `main` (a0b5752) and live. On the live app, in a guest demo, all five screens stayed put on refresh and Back returned through them.
