# 29: "Holds up N Tasks" and most-blocking Insights first

**What to build:** Waiting and Handoff Insight cards show how many **unfinished** Tasks depend on the flagged Task, directly or through a chain of Dependencies, e.g. *"Holds up 3 Tasks"*. The line is hidden when the number is 0. The Insights list is sorted by that number first (most first), then by score. "This is unusual" becomes "this is what to fix first".

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-6**.

## Rules

- Count each Dependent Task once, even when it's reachable through several chains. Done Tasks don't count. Use the existing Dependency code for the traversal.
- Insights about a **Done** Task (marked by ticket 34) sort after all other Insights and never show "Holds up".
- Focus Insights (about a Member) have no count and sort after Task Insights that have the same count, by score.
- Build the count as one reusable piece. Ticket 30 uses the same "Tasks held up" number to break ties.

**Blocked by:** 34

**Status:** ready-for-agent

- [ ] Waiting and Handoff Insights carry a held-up count that includes indirect Dependents, counts each Task once, and excludes Done Tasks
- [ ] Cards show "Holds up N Task(s)", with correct singular and plural, only when N > 0
- [ ] The Insights list is ordered by held-up count, then score. The chip filters keep that order.
- [ ] Insights about Done Tasks sort last and show no held-up line
- [ ] Tests cover direct, indirect, diamond-shaped (Task reachable twice) and Done-Dependent cases
- [ ] Backend `npm test` and `npm run build` pass, and frontend lint and build pass
- [ ] Checked in the browser on the demo overview
