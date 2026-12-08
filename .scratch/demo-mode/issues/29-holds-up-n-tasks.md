# 29: "Holds up N Tasks" and most-blocking Insights first

**What to build:** Waiting and Handoff Insight cards show how many **unfinished** Tasks depend on the flagged Task, directly or through a chain of Dependencies, e.g. *"Holds up 3 Tasks"*. The line is hidden when the number is 0. The Insights list is sorted by that number first (most first), then by score. "This is unusual" becomes "this is what to fix first".

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-6**.

## Rules

- Count each Dependent Task once, even when it's reachable through several chains. Done Tasks don't count. Use the existing Dependency code for the traversal.
- Insights about a **Done** Task (marked by ticket 34) sort after all other Insights and never show "Holds up".
- Focus Insights (about a Member) have no count and sort after Task Insights that have the same count, by score.
- Build the count as one reusable piece. Ticket 30 uses the same "Tasks held up" number to break ties.

**Blocked by:** 34

**Status:** done

- [x] Waiting and Handoff Insights carry a held-up count that includes indirect Dependents, counts each Task once, and excludes Done Tasks
- [x] Cards show "Holds up N Task(s)", with correct singular and plural, only when N > 0
- [x] The Insights list is ordered by held-up count, then score. The chip filters keep that order.
- [x] Insights about Done Tasks sort last and show no held-up line
- [x] Tests cover direct, indirect, diamond-shaped (Task reachable twice) and Done-Dependent cases
- [x] Backend `npm test` and `npm run build` pass, and frontend lint and build pass
- [x] Checked in the browser on the demo overview

## Comments

2026-12-08: Built test-first; code review and browser check still to do.

- `countTasksHeldUp` in `backend/src/utils/graph.ts` is the reusable "Tasks held up" number for ticket 30. It uses `getTransitiveDependents`.
- A Done Task partway down a chain isn't counted, but the unfinished Tasks beyond it are.
- Insights carry `tasks_held_up`, worked out on each read and not stored, because adding or removing a Dependency doesn't recompute Insights. It is 0 for a Done Task and null on a Focus Insight.
- Order: Done Task Insights last; then count, Task before Member at the same count, score, and the old tie-breaks. So Focus Insights follow every unfinished Task Insight.
- Chip filtering already keeps list order (covered in `frontend/test/insight-chips.test.ts`). The card line has no component test (no component test setup).
- On a fresh demo the order starts "Finalize API contract" (holds up 3), then "Resolve payment-service integration" (2). Focus cards are 7th and 8th, so they show only after "Show all" or under the Focus chip.

2026-12-08: Code-review fixes, behaviour unchanged. The `countTasksHeldUp` unit tests are now HTTP tests in `backend/test/insights.test.ts`, the "a Done Task holds up none" rule is inside `countTasksHeldUp`, and the glossary defines **Tasks Held Up**. Counting past a Done Task partway down a chain still awaits an owner decision. Browser check still to do.

2026-12-08, browser check on the demo overview against the local Supabase stack (an existing demo, not a fresh one): lines read "Holds up 3 Tasks", "2 Tasks" and "1 Task"; cards with none showed no line; the order was by count, then Focus, with the Done card last; the Waiting, Handoffs and Focus chips kept that order. Not checked in the browser: the order updating after marking a Task Done or changing a Dependency.

2026-12-08, follow-up (owner feedback: the line was lost among the text): "Holds up N Tasks" is now a light outlined pill (pale pink, medium weight, small icon; a solid version was rejected as too heavy) at the top right of the card header, beside the open arrow. Frontend tests (103), lint and build passed; checked in the browser at one window width. Accepted by the owner, 2026-12-08.

2026-12-08, owner decision: keep counting past a Done Task partway down a chain (the current behaviour).
