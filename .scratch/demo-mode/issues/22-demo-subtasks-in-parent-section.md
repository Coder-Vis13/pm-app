# 22: Demo Subtasks sit in their parent's Section

**What to build:** Every Subtask in the Atlas Mobile Launch demo sits in the same Section as its parent Task, as the glossary requires ("A Task nested directly under another Task (its parent), in the same Section"). The app itself refuses to create anything else (`checkParentTask` in `backend/src/services/taskService.ts` returns 400 "Subtask must belong to the same section as its parent task"). Only the fixture breaks the rule.

Nothing changes on screen. A Section's task table lists only top-level Tasks (`listSectionTasks` filters `parent_task_id IS NULL`), and Subtasks appear only when their parent's row is expanded. So the misplaced Subtasks were never visible in Design or Launch. The change keeps the demo data valid, and it frees up positions in Design and Launch for ticket 23.

**Current state** (fixture `backend/src/demo/demoData.ts`): all four Subtasks have the parent *Implement mobile onboarding* (`taskIds.mobileOnboarding`, Section **Engineering**, position 2).

| Subtask | `taskIds` key | Section now | Position now | Move to |
|---|---|---|---|---|
| Add onboarding empty-state copy | `emptyState` | Design | 2 | Engineering, position **8** |
| Add onboarding progress indicator | `progressIndicator` | Design | 3 | Engineering, position **9** |
| Validate deep-link routing | `deepLinkRouting` | Engineering | 7 | unchanged |
| Run accessibility pass | `accessibilityPass` | Launch | 4 | Engineering, position **10** |

**Technical notes:**
- Change only `section_id` (to `sectionIds.atlasEngineering`) and `position` on those three `createTask` calls. Keep every other field as it is, including IDs, titles, Statuses, dates, history, assignee events and assignees. The curated Task History and Insights must not change.
- `task_section_position_unique` is a unique index on `(section_id, position)`, and it covers Subtasks too. Engineering already uses positions 1–7, so the moved Subtasks take 8, 9 and 10. Design is left with only *Design onboarding flow* (position 1), and Launch with positions 1–3. Ticket 23 relies on exactly these free positions.
- Seeding needs no change. `demoSeedService` already inserts parents before Subtasks and keeps each fixture `position`.
- No Insight feature depends on `section_id`. Section Progress does change: Design loses one Done and one In Progress Subtask from its count, and Engineering gains them. This is expected.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The three Subtasks above sit in Engineering at positions 8, 9 and 10. No other fixture field changes.
- [x] A test in `backend/test/demo.test.ts` asserts that every seeded Subtask has the same `section_id` as its parent. Check it against the seeded data through the API, not the fixture.
- [x] The existing demo tests still pass unchanged: 16 Tasks, 4 Subtasks, history and assignee-event counts per Task, timestamps ≤ now, and Insights non-empty.
- [x] Backend tests (`npm test` in `backend/`, against the local Supabase stack) and `npm run build` pass

## Comments

- 2026-12-05: Built on `feature/demo-subtask-sections` (7fae1fc, 7862041). Backend `npm test` 94/94 and `npm run build` pass. Code review: no hard violations; meets spec. Noted, not changed: positions 8/9/10 mean *Validate deep-link routing* (7) now lists first under its parent; a `createSubtask(parent, …)` helper could derive `section_id` from the parent (the new test catches drift meanwhile).
