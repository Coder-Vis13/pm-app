# 12: Frontend lint clean

**What to build:** `npm run lint` in `frontend/` passes with no errors or warnings. The problems also exist on `main`, and none of them breaks anything for users.

Found during ticket 09 (2026-12-04): 14 errors, 5 warnings. Agreed fixes:

- **react-refresh/only-export-components** (9):
  - `components/ui/badge.tsx`, `button.tsx`, `tabs.tsx`: switch the rule off for `components/ui` (generated shadcn files; that's the library's convention).
  - `pages/section-task-ui.tsx`: move its non-component exports into their own file.
- **react-hooks/set-state-in-effect** (4), in `TaskDetailDialog.tsx` (lines 132, 161, 247) and `CreateTaskDialog.tsx` (line 145): remount each dialog with a `key` when it opens, instead of resetting state in an effect.
- **no-empty-object-type** (1), in `types/database.ts:95`: change `interface Subtask extends Task {}` to `type Subtask = Task`.
- **Warnings:**
  - `HomePage.tsx:81-82`, `useSidebarData.ts:50`: use one shared empty-array constant instead of `x || []`.
  - `TaskDetailDialog.tsx:279`: wrap `loadMembers` in `useCallback` and add it to the effect's dependencies.
  - `TaskTable.tsx:306`: TanStack Table notice. Silence it with a comment that explains why.

**Blocked by:** 09

**Status:** done

- [x] `npm run lint` passes with 0 errors and 0 warnings
- [x] `npm run build` passes
- [x] The dialogs still open with fresh state each time (checked in the browser)

## Comments

**2026-12-05:** Implemented on `feature/sandbox-demo` (66e64c6..fdb4801). Lint 0/0, build passes. Departures from the agreed fixes:
- TaskDetailDialog: a `key` only replaces the reset-on-open effect. So `loadError` and `activityLoading` are now computed from the query, and an incoming task bundle is copied into form state during render. Side effect: reopening Activity after a failed load no longer retries.
- `loadMembers` is called through `useEffectEvent` instead of `useCallback` + deps. This avoids fetching history 2–3 times.
- Dialogs are keyed by an open counter (`useTaskDetailDialog`), not by `selectedTaskId`, so the close animation still plays.

Older bugs found in review (out of scope, not fixed): deleting a subtask can show the parent's stale cached subtasks; moving to an uncached task with Activity open wipes the history.
