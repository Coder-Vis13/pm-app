# 32: Landing page screenshots match the current demo

**What to build:** The two screenshots on the landing page, and their alt text, show the demo as it is after tickets 25–31 and 33–35. Today they show the old demo: 3 Insights, and a task table for an "Engineering" Section that ticket 31 removes.

## Changes

All in `frontend/`:

- **Re-capture `src/assets/atlas-insights.webp`:** the Atlas overview's Insights and Workflow Signals panels, with the new Insight cards.
- **Re-capture `src/assets/atlas-tasks.webp`:** the task table of the **Build & Test** Section.
- **Rewrite both `alt` texts** in `src/components/landing/ProductShowcase.tsx` to describe what the new images actually show.
- **Capture the same way as ticket 16:** from the running demo after Reset demo, at 2x with a 1440×900 CSS px viewport, both images cropped to one shared size and saved as WebP. Update `SHOT_WIDTH` and `SHOT_HEIGHT` if that size changes.
- **Update DM-1** in `docs/features/demo-mode/spec.md`, which still names the Engineering Section's task table (the one change outside `frontend/`).
- **Check the rest of the landing copy** (`src/lib/landing-copy.ts`, `src/pages/LandingPage.tsx`) for claims tickets 25–31 made untrue. Fix only those; no redesign.

**Blocked by:** 25, 26, 27, 28, 29, 30, 31, 33, 34, 35, 36

**Status:** ready-for-agent

- [ ] Both screenshots are captured from the current demo and share one size
- [ ] Both alt texts match their images, with no mention of the Engineering Section or the old 3 Insights
- [ ] No landing page claim contradicts the demo
- [ ] Frontend tests, lint and build pass
- [ ] Checked in the browser: both screenshots load, switch without the frame changing height, and are readable
