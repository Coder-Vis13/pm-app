# 23: Every Atlas Section shows 5–8 Tasks

**What to build:** The Atlas Mobile Launch demo looks like a well-populated, real project. Every Section's task table shows between 5 and 8 top-level Tasks, each Section a different number: Discovery **5**, Design **7**, Engineering **8**, Launch **6**. Today they show 2, 1, 6 and 3. The 14 new Tasks follow the launch timeline: Discovery is finished, Design is mostly done, Engineering is mid-flight, and Launch is mostly To Do. They must leave the curated demo story alone. The same Insights still appear, and Project Health is no worse.

Counts are **top-level Tasks only** (`parent_task_id = null`), because the task table shows those. Subtasks appear only under their parent and don't count.

## Approach

Plain data. Add the Tasks by hand to `createDemoData()` in `backend/src/demo/demoData.ts`, using the existing helpers `createTask`, `createHistory`, `createAssigneeEvent` and `createTaskAssignee`. Make no change to the seed service, the schema or migrations, and don't use a generator script (`backend/src/scripts/seedGenerator.ts` is stale and out of scope). Seeding already remaps every ID, maps the fixture Visitor onto the caller, and shifts every date by whole weeks.

## The 14 Tasks

Checked offline with the real `historyService` / `metricsExtractorService` / `anomalyDetectionService` functions (see "Insights" below). **Use these exact values.** Changing an assignee, a Status or an In Progress edit can tip the Focus Insight.

Visitor is `userIds.visitor`, Priya `userIds.priya`, Mateo `userIds.mateo`, Jordan `userIds.jordan`, Lina `userIds.lina`. All times are UTC on weekdays (Working Hours, Mon–Fri 09:00–17:00), written as `"2026-08-03T09:00:00.000Z"`.

| # | Task ID (`a2000000-0000-4000-8000-…`) | Title | Section · position | Priority | Status | Assignee | Created (= To Do) | In Progress | Done | Due Date |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | …017 | Interview pilot customers | Discovery · 3 | medium | done | Visitor | 08-03 09:00 | 08-04 09:00 | 08-07 15:00 | 08-07 17:00 |
| 2 | …018 | Audit competitor onboarding | Discovery · 4 | low | done | Visitor | 08-04 09:00 | 08-05 10:00 | 08-11 12:00 | 08-12 17:00 |
| 3 | …019 | Size the launch markets | Discovery · 5 | medium | done | Priya | 08-05 09:00 | 08-06 09:00 | 08-13 16:00 | 08-14 17:00 |
| 4 | …020 | Build the mobile design kit | Design · 2 | high | done | Lina | 08-06 09:00 | 08-07 09:00 | 08-21 15:00 | 08-21 17:00 |
| 5 | …021 | Design the paywall screens | Design · 3 | high | done | Lina | 08-10 09:00 | 08-11 09:00 | 08-28 14:00 | 08-28 17:00 |
| 6 | …022 | Write onboarding microcopy | Design · 4 | medium | done | Visitor | 08-12 09:00 | 08-13 09:00 | 08-20 11:00 | 08-21 17:00 |
| 7 | …023 | Usability-test the onboarding prototype | Design · 5 | high | done | Jordan | 08-17 09:00 | 08-18 09:00 | 08-26 16:00 | 08-27 17:00 |
| 8 | …024 | Write push notification copy | Design · 6 | medium | in_progress | Visitor | 09-07 09:00 | 09-08 09:00 | – | 10-09 17:00 |
| 9 | …025 | Design App Store screenshots | Design · 7 | medium | to_do | Lina | 09-14 09:00 | – | – | 10-07 17:00 |
| 10 | …026 | Set up crash reporting | Engineering · 11 | high | done | Mateo | 08-17 09:00 | 08-18 09:00 | 08-25 15:00 | 08-28 17:00 |
| 11 | …027 | Add offline caching to the home feed | Engineering · 12 | medium | to_do | Priya | 09-16 09:00 | – | – | 10-23 17:00 |
| 12 | …028 | Plan the staged rollout | Launch · 4 | high | to_do | Visitor | 09-14 09:00 | – | – | 10-13 17:00 |
| 13 | …029 | Brief the support team | Launch · 5 | medium | to_do | Jordan | 09-17 09:00 | – | – | 10-16 17:00 |
| 14 | …030 | Recruit beta testers | Launch · 6 | medium | in_progress | Jordan | 09-10 09:00 | 09-14 09:00 | – | 10-08 17:00 |

All dates are in 2026. Give each Task a one-sentence `description` in the same voice as the existing ones, for example *"Talk to five pilot customers about their first week with the beta."*

## Per-Task rules (what each Task gets)

- **Task row:** add a `taskIds` key for each one (e.g. `pilotInterviews`). Use `project_id: DEMO_PROJECT_IDS.atlas` and `parent_task_id` null, with `created_at` = the Created time and `due_date` as above. Leave `start_date`, `created_by`, `updated_at` and `updated_by` at the `createTask` defaults (Start Date = Created, created by the Visitor).
- **Task History:** one `createHistory` row per Status the Task went through: `to_do` at Created, then `in_progress` at the In Progress time if there is one, then `done` at the Done time if there is one. **`user_id` is the Task's Assignee** on every row. Continue the ID sequence after the current maximum `h-070`: `h-071` to `h-102` (32 rows: 8 Done Tasks × 3, 2 In Progress × 2, 4 To Do × 1).
- **Assignee events:** exactly one `assignee_added` per Task for its Assignee, at the In Progress time, or at Created for To Do Tasks. **Never** an `assignee_removed`, because a removal could create a Handoff or Unassigned Gap. IDs `e-036` to `e-049`, continuing after `e-035`.
- **Current Assignees:** exactly one `createTaskAssignee` per Task, matching its event. IDs `ta-027` to `ta-040`, continuing after `ta-026`.
- **No Dependencies.** Leave `taskDependencies` unchanged (6), so `ATLAS_DEPENDENCY_COUNT` stays 6.
- **Never Waiting or Blocked**, not even briefly in history. Those Statuses create Idle Time, which feeds the Waiting Insight and Health.
- **Noah** (`userIds.noah`) never appears, as DM-12 requires.

## Constraints these values already meet (keep them if you change anything)

- **Anchor:** every created/history/event time is **before** `FIXTURE_ANCHOR` (2026-09-25 09:00), so the anchor doesn't move. The latest new event is 09-17. Due Dates may be later, since the anchor counts only events.
- **Health:** no new Overdue Task. Every unfinished Task is due on or after 10-07, more than 7 days after the anchor. The seed shift lands the anchor 0–7 days before setup, so those Due Dates are always in the future. Done Tasks can't be Overdue. Progress goes from 4/16 Done to 12/30, so Health stays the same or improves. The existing test's "at least one Overdue Task" and "depCount > 0" still hold through the existing Tasks.
- **Positions:** unique per `(section_id, position)`, Subtasks included (`task_section_position_unique`). These positions assume ticket 22 is done: Design holds only position 1, Engineering 1–10 (Subtasks 8–10), and Launch 1–3.
- **Titles are unique.** The date-shift test looks Tasks up by title.

## Insights (must stay the same)

Insight detection (`anomalyDetectionService`) uses an upper IQR fence (Q3 + 1.5 × IQR) when a group has fewer than 15 samples, and an Isolation Forest, which is **random**, at 15 or more. Run offline on the fixture with dates shifted as the seed does, the results are:

| Insight | Samples before → after | Method | Flagged before | Flagged after |
|---|---|---|---|---|
| Waiting | 7 → 7 (new Tasks have no Idle Time) | IQR | Resolve payment-service integration | same |
| Handoff | 16 → 26 (every Task with ≥ 2 history rows) | Isolation Forest | Resolve payment-service integration (60/60 runs) | same (60/60 runs) |
| Focus | 5 Members | IQR | Visitor | same |

Focus vectors (concurrent In Progress, Tasks Started) go from Visitor 5/11, Priya 1/2, Mateo 0/1, Lina 3/3, Jordan 1/1 to Visitor **6/15**, Priya 1/3, Mateo 0/2, Lina 3/5, Jordan 2/3. After the change the Tasks Started fence is 8, so only the Visitor crosses it. **Tasks Started counts every `in_progress` history row a Member authored**, which is why the Visitor takes 5 of the new Tasks and Lina only 3. Give a persona one more In Progress edit and Lina or the fence can shift. Re-run the check if any value changes.

Handoff already used the Isolation Forest before this change, so its result was random even then. It flagged the same Task in every offline run, but the test assertion below has a very small chance of failing by chance.

**Blocked by:** 22 (Demo Subtasks sit in their parent's Section)

**Status:** wontfix (dropped by the owner 2026-12-08; its changes were already built on `feature/demo-atlas-sections` and later branches include them)

- [x] The 14 Tasks above are in the fixture with exactly these Sections, positions, Statuses, Priorities, Assignees and dates, plus a description each, and the history, assignee-event and assignee rows the per-Task rules describe
- [x] After setup, each Section's task table (top-level Tasks) shows Discovery 5, Design 7, Engineering 8, Launch 6
- [x] `ATLAS_TASK_COUNT` in `backend/test/demo.test.ts` is 30. The Subtask count (4), `ATLAS_DEPENDENCY_COUNT` (6) and `ATLAS_SECTION_COUNT` (4) are unchanged.
- [x] A demo test asserts the top-level Task count per Section (5 / 7 / 8 / 6)
- [x] A demo test asserts the seeded Project's Insights (`GET /api/insights/projects/:id`) are exactly these `(insight_type, entity)` pairs: Waiting on *Resolve payment-service integration*, Handoff on *Resolve payment-service integration*, Focus on the Demo Visitor (the caller's user ID)
- [x] The existing date-shift test passes: every timestamp ≤ now, one whole-week offset for every row, per-Task history and assignee-event counts equal to the fixture's
- [x] My Tasks includes the Visitor's new Tasks (e.g. *Plan the staged rollout*)
- [x] The demo spec's test table (`docs/features/demo-mode/spec.md`, "Seeded content" row) says 30 Tasks instead of 16
- [x] Backend tests (`npm test` in `backend/`, against the local Supabase stack) and `npm run build` pass
- [ ] Checked in the browser after **Reset demo**: each Section looks populated, the overview's Insights panel shows the same three Insights, and Health is not worse than before

**Out of scope (noted):** the landing page's Engineering task-table screenshot (`ProductShowcase.tsx`) will show 6 Tasks where the app now shows 8. Re-capture it with ticket 21's screenshots if wanted. The stale `seedGenerator.ts` is not touched.

## Comments

- 2026-12-05: Built on `feature/demo-atlas-sections` (based on ticket 22's `feature/demo-subtask-sections`). Commits 081a3b9, e476714, 4372e4c, then review fixes 11646e5 (glossary term) and 4e307df (Section-count test is order-independent and tied to `ATLAS_TASK_COUNT`). Backend `npm test` 96/96 and `npm run build` pass. Code review: no hard Standards violations; no Spec findings. Only the browser check after Reset demo is left.
