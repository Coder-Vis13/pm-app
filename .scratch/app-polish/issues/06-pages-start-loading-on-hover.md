# 06: Pages start loading on hover

**What to build:** On a laptop, pointing at a Project, Section or Task starts loading it, so it opens faster when clicked.

- This covers Projects and Sections in the sidebar, the Project card on Home, Sections on the project overview, and Tasks in lists and on Insight cards.
- Moving to an item with the keyboard counts as pointing at it.
- Wait a moment (around 100 ms) before loading, so sweeping the mouse down a list doesn't request everything it crosses.
- Data already loaded and still fresh isn't requested again.
- A failed early load is silent. The normal load on click reports any error.
- For a Project, load the overview but not the Insights: computing them is the heaviest request, and it can write to the database.

**Blocked by:** 01 (both change the same navigation items)

**Status:** ready-for-agent

- [x] Resting on or tabbing to each kind of item starts loading it once
- [x] Sweeping across a list of Tasks starts few or no requests
- [x] Clicking straight away, before the early load finishes, doesn't request the same data twice
- [x] A failed early load shows nothing, and clicking still works
- [x] Hovering never computes Insights
- [x] `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass in the frontend

## Comments

2026-12-25: Built and code-reviewed on `feature/hover-prefetch`, not merged to `main`. Lint, 239 tests and build pass. Browser checks ran in headless Chrome against a fake API and fake auth, before the review fixes, which have test coverage only. Not tabbed to in the browser: sidebar Section, evidence Task, dialog Subtask. Not checked: the real backend, a touch device, or how much faster it feels.

Known limits: hovering a Section while on another Status tab loads "All", which the click doesn't use. Resting on the screen you're already on doesn't refresh it. The "Parent task" button has no early load. If a save's refetch of a parent Task fails while an early load of it is in flight, that error is cleared too (the data stays stale, so it reloads when opened).

2026-12-25: Merged to `main` (90eb411), pushed and live (the new code is in the live bundle). Hover loading not yet tried on the live app.
