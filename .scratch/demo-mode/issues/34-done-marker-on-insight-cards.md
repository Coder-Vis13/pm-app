# 34: Insight cards show when their Task is Done

**What to build:** A Waiting or Handoff Insight about a **Done** Task stays visible and carries a **Done** marker, so it reads as history and not as a live problem. A visitor who finishes a Task can then see that it worked.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-11**. Glossary: **Insight**.

## Rules

- Only Task Insights get the marker; a Focus Insight is about a Member.
- Done cards still count in the total and in the chip filter counts.
- The marker uses the existing Done Status colours and includes the word "Done", so it doesn't rely on colour.
- Card order is not part of this ticket (ticket 29 owns it).

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Waiting and Handoff cards about a Done Task show a "Done" marker
- [x] Cards about unfinished Tasks and Focus cards show none
- [x] After a Task is set to Done, or reopened, its cards match on the next look at the overview
- [x] Counts are unchanged by the marker
- [x] Tests cover the above. Backend `npm test` and `npm run build` pass, and frontend tests, lint and build pass
- [x] Checked in the browser on the demo overview

## Comments

2026-12-08: Built on `feature/insight-done-marker` (f48e416, 1ca5782) and code-reviewed. Browser check run on the local Supabase stack: Done marker appears on the Waiting and Handoff cards, clears on reopen, counts stay 9 / 3 / 4 / 2, Focus cards unmarked. The card rendering has no automated test (no component test setup).
