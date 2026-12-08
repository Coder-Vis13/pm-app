# 35: Focus card no longer says "recently"

**What to build:** The Focus card says "N recently started tasks", but the count (**Tasks Started**) has no time limit: it is every Task the Member has edited while it was In Progress. Reword the card to match.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-12**.

## Wording

*"Has 5 tasks in progress and has worked on 9 tasks while they were in progress."* Handle the singular for both numbers. The text is built in `frontend/src/data/project-overview/formatters.ts`. No change to the calculation.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] The Focus card uses the new wording, with correct singular and plural
- [x] No Insight card says "recently"
- [x] Frontend tests, lint and build pass
- [x] Checked in the browser on the demo overview

## Comments

2026-12-08: Built on `feature/focus-card-wording` (a1463a0) and code-reviewed, with no changes needed. The Focus sentence moved to `frontend/src/lib/focus-explanation.ts` so `node --test` can load it. Browser check run on an existing demo Workspace (not reset): the Focus card read "Has 5 tasks in progress and has worked on 9 tasks while they were in progress." Singular forms are covered by tests only.
