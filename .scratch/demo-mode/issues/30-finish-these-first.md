# 30: "Finish these first"

**What to build:** A small section on the Project overview, **above the Insights list**, titled **"Finish these first"**, with the subtitle *"Ranked by how many problems finishing each would clear."* It lists up to 3 unfinished Tasks whose finishing would clear the most **Attention Items** (Idle, Overdue, or an Open Dependency). Each row opens its Task and reads, for example:

> **Resolve payment-service integration**
> Unblocks 3 Tasks · no longer Overdue · no longer Blocked
> ⬤ At Risk → ⬤ Healthy if finished ← only when the rating would change

Once ticket 25 is in, finishing a listed Task visibly changes the rating, the "Attention: N need review" count and the Insights. That shows the whole loop working.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-8, IC-9**. Glossary: **Attention Item**.

## Rules

- For each unfinished Task, rerun the **existing** Project Health calculation with that Task set to Done and everything else unchanged. Record which Attention Items that clears (the Task itself no longer Idle or Overdue, and Dependent Tasks whose Open Dependencies all go away) and whether the rating would change.
- **Ranking:** (1) the rating would change; then (2) most Attention Items cleared; then (3) most Tasks held up (ticket 29's count).
- Tasks that clear no Attention Item are left out. If none clears any, the whole section is hidden.
- **Never show the Health Score**, and never talk in points (IC-9). Only the rating appears, in the existing Health badge colours.
- Never use "bottleneck" on screen.

**Blocked by:** 29 ("Holds up N Tasks" and most-blocking Insights first)

**Status:** wontfix

- [ ] The Project overview data includes the top 3 Tasks, with the Attention Items each would clear and any rating change, worked out by the existing Health calculation
- [ ] Ranking follows rating change, then Attention Items cleared, then Tasks held up. Tasks clearing nothing are excluded.
- [ ] Unit tests cover: clearing a Blocking Task's Dependents, clearing the Task's own Idle or Overdue state, a rating change, a Task that would clear nothing (excluded), and the empty case (section hidden)
- [ ] The section renders with title, subtitle and rows as specified, and clicking a row opens the Task
- [ ] No Health Score or points appear anywhere on screen
- [ ] Backend `npm test` and `npm run build` pass, and frontend lint and build pass
- [ ] Checked in the browser on the demo: the section shows sensible Tasks, and after marking the top one Done (with ticket 25 in), the rating, Attention count and the section itself update

## Comments

2026-12-08: Dropped by the owner. It mostly repeated the Insights and depended on rules a user can't see. It had been built on `feature/finish-these-first`, which stays unmerged. If it is ever revived: it listed Tasks that still had their own Open Dependency, and its row wording used "Unblocks", which clashes with the **Blocked** Status.
