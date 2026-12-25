# 36: The project overview reads clearly to a first-time visitor

**What to build:** Fix five things on the project overview that confuse someone who doesn't know how the app works. Found in ticket 27's browser check.

## Changes

1. **Project health no longer contradicts the page.** A Healthy Project says *"Project workflow is stable with no major blockers detected."* beside "11 need review", 9 Insights and a Task Idle for 46 working days. Keep the rating rules and Health Score as they are. Change only the Healthy summary (`buildHealthSummary` in `workflowMetricsService.ts`): when there are Attention Items, say the Project is on track but has work to review, and never claim there are no blockers. The "strong completion momentum" summary follows the same rule.
2. **No empty comparisons in "See the evidence".** Show a bar pair only when this Task or Member is above the Baseline, so pairs such as "None vs None" and "2 vs 2" disappear. An Insight with no pair left has no button.
3. **One duration style.** Workflow Signals shows "123d 5h" while the cards say "working days". Show its total in the same words as the cards (`formatDurationWords`).
4. **Clearer Focus wording.** Replace *"Has worked on 6 tasks while they were in progress."* with *"Has started 6 Tasks in this Project."* Don't suggest a time limit (IC-12).
5. **"Guest" doesn't read as a placeholder.** When a Focus Insight is about the signed-in user, its card title reads *"Guest (you)"* (their display name, then "(you)"). Display only: no data or glossary change.

**Blocked by:** 27 ("See the evidence" panel)

**Status:** resolved

- [x] A Healthy Project with Attention Items has a summary that agrees with them, and the rating is unchanged
- [x] "See the evidence" shows only pairs above the Baseline, and no button when none is
- [x] Workflow Signals and Insight cards word durations the same way
- [x] The Focus sentence reads as above, with the singular correct for 1 Task
- [x] A Focus Insight about the signed-in user is marked "(you)", and other Members are not
- [x] Backend `npm test` and `npm run build` pass, and frontend tests, lint and build pass, with unit tests for each change
- [x] Checked in the browser on a fresh demo overview

## Comments

Built test-first.

- With no Attention Items, both Healthy summaries are unchanged.
- "See the evidence" shows a pair only when the stored figure is above its Baseline and the two sides also read differently (17h against 15h, both "2 working days", is left out). No pair left means no button.
- A total of no Idle Time reads "None", as a Baseline does. The compact `formatDuration` had no other use and is removed.
- The fallback sentence for an Insight stored without Baselines uses the new Focus wording too. Spec IC-5 and IC-12 are updated to match.
- Every Focus sentence capitalises "Task"/"Tasks", and the "started N Tasks in this Project" wording is built in one place (`focus-explanation.ts`).
- The Healthy summaries are tested through the HTTP API (`backend/test/metrics.test.ts`).

2026-12-08, browser check on a fresh demo overview against the local Supabase stack: Healthy summary "on track, but has work to review" beside 12 need review; all 9 cards kept the button and no pair read the same on both sides; Workflow Signals read "124 working days"; "Guest (you)" and "Has started 6 Tasks in this Project." showed. Not checked in the browser: narrow widths, and a card with no pair left (tests only).

Open: "on track" is a term `docs/glossary.md` avoids under Project Health (kept, as this ticket asks for it). A card's own comparison line can still read the same on both sides.

2026-12-08, follow-up (owner feedback: opening a panel left a blank area beside the neighbouring card): Insight cards are now one full-width column instead of a two-column grid. On a wide card the figures sit beside the text and the evidence bar pairs use two columns. Card content is unchanged. Checked in the browser on desktop, and at 340px and 640px card widths by constraining the card list (not at real window sizes).
