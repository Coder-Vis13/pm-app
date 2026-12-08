# 31: Atlas has three fuller Sections that tell the launch story

**What to build:** The Atlas Mobile Launch demo has **3 Sections instead of 4**, each with more Tasks. No Task is added or deleted; existing Tasks move. Read left to right, the Sections tell one story: research and design are finished, the trouble is in build and test, and launch preparation is only starting.

## Sections (top-level Tasks, in this order)

| Research & Design (10) | Build & Test (9) | Launch Readiness (7) |
|---|---|---|
| Define launch scope | Finalize API contract | Recruit beta testers |
| Interview pilot customers | Resolve payment-service integration | Write push notification copy |
| Audit competitor onboarding | Implement mobile onboarding | Design App Store screenshots |
| Size the launch markets | Build release analytics | Write launch communications |
| Approve product requirements | Set up crash reporting | Brief the support team |
| Design onboarding flow | Add offline caching to the home feed | Plan the staged rollout |
| Build the mobile design kit | Conduct security review | Prepare App Store submission |
| Write onboarding microcopy | Create QA test plan | |
| Design the paywall screens | Run regression suite | |
| Usability-test the onboarding prototype | | |

## Approach

- **Plain data** in `backend/src/demo/demoData.ts`. No change to the seed service, schema, migrations or detection.
- Replace the four Sections with three, with a one-line description each.
- Change only each Task's `section_id` and `position`. Keep Task ids, titles, descriptions, Statuses, dates, Assignees, history, assignee events and Dependencies exactly as they are.
- A Subtask moves with its parent (ticket 22). Positions stay unique per `(section_id, position)`, Subtasks included.
- No Task is renamed: the existing titles match the Dependency chain, and tests and tickets 25 and 30 refer to them.
- This replaces ticket 23's Section counts and its "5–8 per Section" rule.

**Blocked by:** 24

**Status:** Done

- [x] After setup the Project has exactly 3 Sections, Research & Design, Build & Test and Launch Readiness, in that order
- [x] Their top-level Tasks are the ones above, in that order (10 / 9 / 7)
- [x] Every Subtask is in its parent's Section
- [x] Still 36 Tasks (10 Subtasks) and 6 Dependencies
- [x] The same 9 Insights and the same Project Health as after ticket 24
- [x] Demo tests updated for the new Section names and counts
- [x] The spec's "Seeded content" row says 3 Sections
- [x] Backend `npm test` and `npm run build` pass
- [x] Checked in the browser after Reset demo

**Out of scope:** re-capturing the landing page screenshots (`ProductShowcase.tsx`), which is ticket 32.

## Comments

- 2026-12-08: Built and code-reviewed on `feature/demo-three-sections` (818a1f0, 0777524, cf67914). Backend `npm test` (101 passed) and `npm run build` pass. Same 9 Insights and Health (Healthy, 81) over 10 seeds before and after, from a temporary test; the committed tests assert margins only. Browser check not done: the Chrome extension wasn't connected.
- 2026-12-08: Owner confirmed the browser checks are done. Ticket closed.
