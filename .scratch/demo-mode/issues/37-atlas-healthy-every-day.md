# 37: Atlas stays Healthy on every day of the week

**What to build:** A freshly seeded Atlas Mobile Launch shows Healthy, with exactly 5 overdue Tasks, whatever day or time the demo is set up. Today it flips to Critical for about 3.5 days of every week.

- Found by the new CI job (2026-12-17): "the seeded Project's Health is no worse than before ticket 24" fails when run on a Tuesday evening to Friday morning (UTC), locally and in CI.
- Cause: the seed shifts every date by whole weeks from `FIXTURE_ANCHOR` (Fri 25 Sep 09:00 UTC). Four non-done Tasks are always overdue (due before the anchor). Two more are overdue only part of the week: "Build release analytics" from Fri 17:00, "Run regression suite" from Tue 17:00 until Fri 09:00. The overdue count is 4, then 5, then 6, and 6 makes the Project Critical. The test's comment "5 is the most it reaches" is wrong.
- Fix, in the seed data: give "Build release analytics" a due date before the anchor, so it is always overdue. Give "Run regression suite" a due date at least a week after the anchor, so it is never overdue. The overdue count is then 5 at every moment, matching the baseline (12 Attention Items: 4 Idle, 5 Overdue, 3 with an Open Dependency).
- Add a deterministic test over the fixture data (not the real clock) that checks the overdue count at every hour of a simulated week, and correct the wrong comment.
- Do not loosen the Health test's limits: 6 overdue would only pass by accepting a Critical demo.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The fixture's overdue count is exactly 5 at every hour of a simulated week
- [x] "the seeded Project's Health is no worse than before ticket 24" passes on any day
- [x] The test's comment about the overdue count is corrected
- [x] The fixture still tells the launch story: the due dates make sense beside the Tasks' statuses and Dependencies
- [x] Full backend suite passes (`npm test`) and the typecheck passes

## Comments
