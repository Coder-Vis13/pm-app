# 26: Each Insight card compares with the Project's typical value

**What to build:** Under its Narrative, every Insight card shows one plain line comparing the measure where it stands out most with the Project's **Baseline** for that measure. For example: *"Idle 46 h · typical here: 6 h"*, or for a Focus Insight *"5 Tasks In Progress · typical: 2"*. Anyone can see at a glance that the Insight came from comparing real data. The card face shows **no** method name, score or cutoff.

The backend also starts storing, for each Insight, **which method found it** (IQR or Isolation Forest) and **how many items it was compared with**, ready for ticket 27.

Spec: `docs/features/demo-mode/spec.md`, "Insight credibility upgrade", **IC-4**, plus the backend part of **IC-5**. Glossary: **Baseline**.

## Rules

- **Baseline** = the **median** of a measure across the Project's Tasks (or its Members, for Focus Insights). Use the median, not the mean, so the outliers being flagged don't pull it up. Compute it over the same rows that went into detection.
- The measure shown is the one **furthest above its Baseline** (largest value ÷ Baseline), for both methods. A Baseline of 0 with a positive value counts as furthest above.
- **Minimal ML change:** the detection algorithm itself doesn't change. The detection result only gains two fields: the method used and the sample size. Baselines are computed where Insights are stored, not inside detection. All of this is stored in the Insight's `metrics`.
- Hours are Working Hours, rounded to whole hours. Labels use glossary terms (Idle, Handoffs, Unassigned Gap, Status Interval, In Progress, Tasks Started), never "anomaly".

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Every stored Insight's `metrics` includes the method (`iqr` or `isolation_forest`), the sample size, and a Baseline for each of its measures
- [x] Unit tests cover the median Baseline, the "furthest above Baseline" choice (including Baseline 0), and both methods reporting their name and sample size
- [x] Each Insight card shows the comparison line with the right measure, value and Baseline, worded in plain language with glossary terms
- [x] The card face shows no method name, score or cutoff
- [x] Insights stored before this change (without these fields) still render without the line, and nothing breaks
- [x] Backend `npm test` and `npm run build` pass, and frontend lint and build pass
- [x] Checked in the browser on the demo overview

## Comments

2026-12-08: Built on `feature/insight-baseline-comparison` (663e18b), on top of `feature/focus-card-wording`, and code-reviewed with the findings fixed. Browser check run on a fresh demo against the local Supabase stack: all 9 cards showed a line, with no method, score or cutoff. Old Insights without Baselines are covered by tests only.

Open for the owner: all 3 Waiting cards read "Currently Idle N h · typical here: 0 h" and all 4 Handoff cards read "N Handoff(s) · typical here: 0". This follows the rules as written (a Baseline of 0 counts as furthest above), but it is a weak comparison. Also, Baselines are taken over the compared rows only (this ticket), while IC-4 and the glossary say "across the Project's Tasks".

2026-12-08, follow-up (owner feedback: the card repeated the same figures): the plain comparison line is replaced by a two-part panel (this figure beside "Typical" / "Typical here"), the headline metric line is gone, and the sentence now gives only the other facts, in whole hours. This supersedes "one plain line" above and in IC-4.

2026-12-08, second follow-up (owner feedback): durations now read in working days (8 Working Hours; also on the Workflow Signals total, which had divided by 24). Waiting leads with total Idle Time and Handoff with the Unassigned Gap, never a count; Focus keeps the "furthest above" rule. A zero duration Baseline reads "None". "All of it" wording removed, and the comparison panel is now compact (14px figures under a divider). This supersedes the "furthest above" and "whole hours" rules above for Waiting and Handoff, and answers the "typical here: 0" question for Waiting. Handoff gap cards still read "Typical here: None", because most Tasks have no Unassigned Gap.

2026-12-08: Owner reviewed the follow-ups and marked the ticket done.
