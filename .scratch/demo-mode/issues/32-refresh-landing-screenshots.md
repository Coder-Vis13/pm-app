# 32: Landing page screenshots match the current demo

**What to build:** The two screenshots on the landing page, and their alt text, show the demo as it is after tickets 25–29, 31 and 33–35. Today they show the old demo: 3 Insights, and a task table for an "Engineering" Section that ticket 31 removes.

## Changes

All in `frontend/`:

- **Re-capture `src/assets/atlas-insights.webp`:** the Atlas overview's Insights and Workflow Signals panels, with the new Insight cards.
- **Re-capture `src/assets/atlas-tasks.webp`:** the task table of the **Build & Test** Section.
- **Rewrite both `alt` texts** in `src/components/landing/ProductShowcase.tsx` to describe what the new images actually show.
- **Capture the same way as ticket 16:** from the running demo after Reset demo, at 2x with a 1440×900 CSS px viewport, both images cropped to one shared size and saved as WebP. Update `SHOT_WIDTH` and `SHOT_HEIGHT` if that size changes.
- **Update DM-1** in `docs/features/demo-mode/spec.md`, which still names the Engineering Section's task table (the one change outside `frontend/`).
- **Check the rest of the landing copy** (`src/lib/landing-copy.ts`, `src/pages/LandingPage.tsx`) for claims tickets 25–31 made untrue. Fix only those; no redesign.

**Blocked by:** 25, 26, 27, 28, 29, 31, 33, 34, 35, 36

**Status:** in progress (built and reviewed; waiting for the owner to decide on the edited Insights screenshot)

- [ ] Both screenshots are captured from the current demo and share one size
- [x] Both alt texts match their images, with no mention of the Engineering Section or the old 3 Insights
- [x] No landing page claim contradicts the demo
- [x] Frontend tests, lint and build pass
- [x] Checked in the browser: both screenshots load, switch without the frame changing height, and are readable

## Comments

**2026-12-08: built.**
- **Capture:** local stack (local Supabase, backend and frontend from this branch), after Reset demo, headless Chromium at 1440×900 CSS px, 2x. Both images are WebP (quality 88) at 2288×1724, up from 2288×1360.
- **Owner to confirm: the Insights shot is edited.** The heading through Workflow signals is about 1,280 CSS px tall with the four cards listed first, too tall for one frame shared with the task table. The second card (Waiting, Resolve payment-service integration) and fourth card (Handoff, Implement mobile onboarding) were hidden before the screenshot. Everything shown is the app's own rendering and data.
- **Task table:** the Build & Test Section, with the Subtask of "Set up crash reporting" expanded.
- **Copy:** no change to `landing-copy.ts` or `LandingPage.tsx`. Borderline: the Insights feature block and the hero's Focus line speak only of In Progress Tasks, while a Focus Insight can also be about Tasks Started (the Demo Visitor's own is).
- **Checks:** frontend tests (103), lint and build pass. In headless Chromium at 1440 and 390 px wide, both images load, switching keeps the frame's height, and there is no horizontal overflow or console error. Text is readable at 1440 px (images shown 1040 px wide); at 390 px (334 px wide) it is too small to read.

