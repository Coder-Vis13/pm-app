# 33: Identical data gives identical Insights

**What to build:** Recalculating Insights on unchanged data returns the same Insights with the same scores, and two freshly reset demos show the same ones. Today Isolation Forest is random, so a Task near the 0.65 cutoff can be flagged on one calculation and not the next. Since ticket 25 recalculates after every change, cards come and go and look like a bug (after finishing *Resolve payment-service integration*, its Waiting card stayed in 18 of 30 recalculations).

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-10** (replaces IC-2's rejection of seeding).

## Approach

- The `isolation-forest` library has no seed option and calls `Math.random` (its own `treeNode.js`, and `knuth-shuffle`). Its `fit()` is synchronous: swap in a fixed-seed generator for the model run only, and restore `Math.random` in a `finally`. No fork, no patched dependency, no change to the detection method or cutoff.
- Give the model its rows in an order based on their **measured values**, not their ids, which differ between Demo Workspaces. Rows with identical values are interchangeable.
- Durations such as current Idle Time still grow with time, so results may change as time passes. That is expected.
- Don't pick a seed to force a particular card. The seeded demo must still meet IC-1 and IC-2.

**Blocked by:** None (can start immediately)

**Status:** Done

- [x] Repeated recalculations of unchanged data flag the same Insights with the same scores
- [x] Two freshly seeded Demo Workspaces get the same Insights
- [x] The order rows are loaded in does not affect the result
- [x] `Math.random` is restored afterwards, including when the model throws
- [x] The demo still yields 8–12 Insights meeting IC-1, with Waiting ones from Isolation Forest
- [x] Comments that say Isolation Forest is random (`demoData.ts`, `anomalyDetectionService.ts`) are updated
- [x] Backend `npm test` and `npm run build` pass

## Comments

- 2026-12-08: Built and code-reviewed on `feature/same-data-same-insights` (f94ba03, 8119fb9, 491625d). Backend `npm test` (112/112), typecheck and build pass.
- 2026-12-08: Browser check done by the owner.
- Seed is 42, fixed before any run; no other seed tried.
- Review fixes: one `now` per Insight compute; cards are listed by score, then Insight type, then Task title or Member name. The demo's first 4 are 3 Waiting and 1 Handoff, so Focus cards show only after "Show all" or through their chip.
- Known limits: results and order can change as time passes; scores from Isolation Forest and IQR are not on the same scale (ranking is ticket 29, IC-6).
