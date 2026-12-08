# 25: Insights update straight after a change

**What to build:** When someone changes a Task (its Status, Assignees, or anything else recorded in Task History), the next time anyone opens the Project overview, the Insights are recalculated. Today, stored Insights are served for up to 15 minutes, so a Demo Visitor who unblocks or finishes a Task sees nothing change, and the Insights look hard-coded.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-7** (extends §5.9).

## Approach

When Insights are read, also recompute them if the newest Task History or assignee change on any of the Project's Tasks is newer than the stored Insights' `computed_at`. Keep the existing 15-minute expiry as well. This is one extra lookup on read, and it changes no detection logic.

**Blocked by:** None (can start immediately)

**Status:** Done

- [x] Changing a Task's Status, then reading the Project's Insights, returns Insights with a newer `computed_at` that reflect the change
- [x] Adding or removing an Assignee also triggers a recompute on the next read
- [x] With no changes since the last compute and under 15 minutes old, a read returns the stored Insights without recomputing
- [x] The 15-minute expiry still triggers a recompute on its own
- [x] Changes in another Project don't trigger a recompute
- [x] API tests cover the four cases above. Backend `npm test` and `npm run build` pass.
- [x] Checked in the browser: in the demo, mark *Resolve payment-service integration* as Done, return to the overview, and see its Insights change

## Comments

- 2026-12-08: Built and code-reviewed on `feature/insights-update-after-change` (4c4297c, 1fd6327).
- Browser check tip: use the Waiting filter chip or "Show all". After marking the Task Done, its Waiting card either disappears (12 of 30 recomputes) or loses "Currently idle for … days" (18 of 30). Only 4 cards show by default and their order changes on each recompute.
- Known limits: Dependency changes don't trigger a recompute (matters for 29 if its count is stored with Insights); `computed_at` uses the backend clock and history rows the database clock.
- 2026-12-08: Browser check passed. Owner: change made on the Section page, then the overview, on current demo data. Claude: change made in the overview's Task dialog, without reload, on an older 14-Task demo; the Insights request refetched and the Waiting card lost "Currently idle".
