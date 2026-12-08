# 24: Demo shows 8–12 Insights, with Waiting ones from Isolation Forest

**What to build:** After **Reset demo**, the Atlas Mobile Launch overview shows **8–12 Insights** instead of 3. They cover all three kinds (Waiting, Handoff, Focus) with at least 2 of each, sit on at least 6 different Tasks, and involve at least 3 different Personas. They tell one believable story (e.g. the payments work is stuck, QA waits on it, one Persona is spread thin), not random noise. The Waiting Insights are found by Isolation Forest, so the ML part of the pipeline really runs in the demo. The Insights panel gets a **"Show all (N)"** toggle so none are hidden behind the current 4-card limit.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-1, IC-2, IC-3**.

## Approach

- **Plain data.** Extend the Atlas fixture with Status changes (Waiting / Blocked stretches), Handoffs (a Task losing its last Assignee, then gaining a new one) and concurrent In Progress work, using the existing fixture helpers. Don't change the detection algorithm, the seed service, the schema or the migrations.
- **Isolation Forest must run for Waiting.** Detection only switches from the IQR rule to Isolation Forest once **15 or more** Tasks have Idle evidence. Today only 7 do. Give at least 15 Atlas Tasks some Idle Time. Most should be short and ordinary, so the long ones stand out. (Handoff already runs on Isolation Forest, with 26 samples. Focus stays on IQR, since five Personas can never reach 15.)
- **Isolation Forest is random.** Design the data so flagged Tasks score clearly above the 0.65 cutoff and normal ones clearly below it. Then repeated loads give the same Insights. Check this offline by running the real pipeline functions on the shifted fixture many times (ticket 23 did the same with 60 runs). Don't seed the random number generator.
- Build on `feature/colour-polish`, which already contains ticket 22's and 23's fixture changes. Keep every constraint ticket 23 lists: events before `FIXTURE_ANCHOR`, unique positions and titles, Noah never appears, and Health no worse than today.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] After setup, `GET /api/insights/projects/:id` returns 8–12 Insights: at least 2 Waiting, 2 Handoff and 2 Focus, on at least 6 distinct Tasks and at least 3 distinct Members
- [x] At least 15 Atlas Tasks have Idle evidence, so Waiting detection uses Isolation Forest. A test asserts this, so a later fixture change can't quietly switch the model off.
- [x] An offline check of many runs (e.g. 60) flags the same Waiting and Handoff Insights every time. Record the results in a Comment on this ticket.
- [x] The curated-Insights test asserts with a margin ("these Insights are always present", "counts within 8–12"), not an exact list
- [x] The Insights panel shows a "Show all (N)" toggle when there are more than 4 Insights. It expands to every Insight, and the chip filters still work.
- [x] The existing demo tests (date shift, Section counts, Task counts, My Tasks) still pass, with their constants updated if Task counts change
- [x] Backend `npm test` and `npm run build` pass, and frontend lint and build pass
- [x] Checked in the browser after Reset demo: 8–12 Insights, "Show all" works, and Project Health is no worse than before

## Comments

**2026-12-08, offline Isolation Forest stability check (250 runs).** The real pipeline functions (`buildStatusTimeline`, `extractAssigneeHandoffs`, `extractStatusChange`, `extractWaitingMetrics`, `extractHandoffMetrics`, `detectProjectAnomalies`, unseeded) ran on `createDemoData()` at 25 "now" points across the week after `FIXTURE_ANCHOR`, 10 runs each. **The same 9 Insights came up in 250 of 250 runs** (3 Waiting, 4 Handoff, 2 Focus, on 6 distinct Tasks).

| Kind | Insight | Method (samples) | Score range |
|---|---|---|---|
| Waiting | Resolve payment-service integration | Isolation Forest (35) | 0.778–0.839 |
| Waiting | Finalize API contract | Isolation Forest (35) | 0.744–0.796 |
| Waiting | Run regression suite | Isolation Forest (35) | 0.734–0.769 |
| Handoff | Resolve payment-service integration | Isolation Forest (36) | 0.722–0.761 |
| Handoff | Implement mobile onboarding | Isolation Forest (36) | 0.716–0.762 |
| Handoff | Design onboarding flow | Isolation Forest (36) | 0.716–0.760 |
| Handoff | Build release analytics | Isolation Forest (36) | 0.706–0.758 |
| Focus | Demo Visitor | IQR (5) | 0.667 (cutoff 0.5) |
| Focus | Lina | IQR (5) | 0.533 (cutoff 0.5) |

- Isolation Forest cutoff is 0.65. The lowest flagged score is 0.706. The highest unflagged score is 0.607 (Run accessibility pass, Waiting, only on the last day of the week); every other unflagged score is under 0.44.
- There are 9 Insights, not 10. Four Waiting outliers mask each other on three measures. Focus uses IQR with 5 Members across two measures, so it can flag at most 2.
- Reaching these margins took 6 extra finished Subtasks (30 → 36 Atlas Tasks). The top-level count in each Section is unchanged.

**2026-12-08, code review follow-up.**
- **Health:** checked with the real overview endpoint. Before and after ticket 24 it is Healthy, score 81. Progress went from 12/30 to 18/36, and Idle, Overdue and Open Dependency stay at 4, 5 and 3. A test now pins it.
- **Ticket 23's "never Waiting or Blocked" rule:** all 14 of its Tasks now have Waiting or Blocked history, and this was left on purpose. Health only uses current Statuses, which are unchanged. Restoring the rule dropped the lowest flagged score to 0.694, below the 0.70 margin.
- **Ticket 23's single-assignee-event rule:** "Write push notification copy" now has a second assignee event (Lina, e-051), which Lina's Focus Insight relies on.
- **Offline check, rerun:** 250 runs, the same 9 Insights every time. The lowest flagged score is 0.709, and the highest unflagged is 0.601.

**2026-12-08:** marked Done by the owner.
