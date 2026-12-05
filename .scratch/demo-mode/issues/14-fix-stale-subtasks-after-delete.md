# 14: Subtask changes show stale data on the parent Task

**What to build:** When you delete, edit or change the status of a Subtask from its own detail dialog and then go back to the parent Task, the parent's Subtasks list should show the change straight away.

- Found in the ticket 12 code review (2026-12-05). This bug was already on the branch before ticket 12; the old effect-based code behaved the same way.
- Cause (confirmed by reading the code, 2026-12-05): the dialog caches each Task's detail bundle, fresh for 2 minutes. Nothing refreshes the parent's cached bundle after a Subtask changes. On delete, `deleteCurrentTask` in `frontend/src/components/task-detail-dialog/TaskDetailDialog.tsx` fetches the fresh Subtasks and sets them by hand, but switching to the parent loads its *cached* bundle, and the bundle sync during render (`bundle !== syncedBundle`) runs `setSubtasks(bundle.subtasks)`, overwriting the fresh list. Edit and status change never touch the parent's bundle, so going back shows the old title or status.
- Fix (agreed 2026-12-05):
  - `notifyTaskUpdated` also refetches the parent's task-detail bundle (`refetchType: "all"`) when `task.parent_task_id` is set, and returns that refetch.
  - The Subtask branch of `deleteCurrentTask` calls `notifyTaskUpdated(task)`, awaits the parent refetch, then switches to the parent. Its hand-written `getSubtasks` / `setSubtasks` goes.
  - The `getSubtasks` / `setSubtasks` in `saveChanges` goes (it put the parent's Subtasks into the Subtask's own state).
  - Only the bundle sync sets `subtasks`.

**Blocked by:** 12

**Status:** done

- [x] Reproduced: open a parent, open one of its subtasks, delete it from the subtask's dialog, and the parent's list still shows it
- [x] After the fix, the parent's Subtasks list and count leave out the deleted subtask straight away
- [x] Edit a Subtask's title, save, go back: the parent's list shows the new title straight away
- [x] Change a Subtask's status, go back: the parent's list shows the new status badge straight away
- [x] Deleting a Subtask from its own dialog also refreshes section lists, My Tasks and project overviews
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser

## Comments

- 2026-12-05: Reproduced all three in the browser (demo workspace, "Implement mobile onboarding"): after a delete, a title edit and a status change on a Subtask, going back showed the deleted Subtask, the old title and the old status. After the fix, all three show correctly the moment the parent appears (polled every 50 ms during the delete: no error flash, no stale step in between). Home's task count dropped 15 → 14 without a reload. `npm run lint` clean, `npm run build` passes.

