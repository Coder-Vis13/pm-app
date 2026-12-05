# 15: Activity history is wiped when moving to an uncached task

**What to build:** Open a task's detail dialog, expand Activity, then move to a parent or subtask that hasn't been loaded yet. The Activity section should show that task's history, not an empty list.

- Found in the ticket 12 code review (2026-12-05). This bug was already on the branch before ticket 12; the old effect-based code behaved the same way.
- Suspected cause, in `frontend/src/components/task-detail-dialog/TaskDetailDialog.tsx`:
  - The activity effect starts as soon as `currentTaskId` changes.
  - The task bundle arrives later. Its sync during render (around line 163) then runs `setHistory([])`, `setAssigneeEvents([])` and `setActivityLoadedForTaskId(null)`.
  - This either wipes history that has already loaded, or races with the fetch still in flight.
- Confirm the exact sequence before fixing it.
- Likely fix: reset the activity state only when the task id changes, not when a new bundle arrives. That also stops a refetch of the same task (after a save, for example) from clearing its history. Keep the "show fresh state each time the dialog opens" behaviour from ticket 12.

**Traced sequence (2026-12-05, from the code):** moving from task A to an uncached task B with Activity open starts the activity fetch for B at once, while B's bundle is still in flight. Then:

- **Activity wins the race:** B's history shows, then the bundle sync clears it, the spinner returns and the history is fetched a second time (flash + duplicate request).
- **Bundle wins the race:** the sync also clears the project members (`setMembers([])`, `setMembersLoadedForTaskId(null)`), which are not reloaded, so every Activity entry says "A member" instead of the person's name.
- A save refetches the same task's bundle, and that sync clears the history `refreshActivity` just loaded.

**Decided fix:** remove the activity and members resets from the bundle sync. `activityLoadedForTaskId !== currentTaskId` and `membersLoadedForTaskId === task.id` already handle a task switch, and the Activity panel shows the spinner instead of the list while loading, so the old task's history is never visible. The dialog's `key` still gives fresh state on each open.

**Blocked by:** 12

**Status:** done

- [x] Reproduced in the browser (Activity open, move to an uncached subtask or parent)
- [x] After the fix, the history loads for the new task, the spinner stops, and saving a change still refreshes the activity
- [x] After moving to an uncached task, Activity entries show people's names, not "A member"
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser

## Comments

**2026-12-05: reproduced and fixed.** Each ordering was forced by delaying one request in the browser (XHR delay hook), from "Implement mobile onboarding" to its subtasks.

- Before, task bundle delayed 2.5s: history fetched, discarded when the bundle synced, then fetched a second time.
- Before, history delayed 2.5s: the bundle sync emptied the members, which were never refetched, so every entry read "A member changed status…".
- After (fresh page, empty cache): one history fetch in each ordering, and names show ("Guest changed status…").
- After, saving a priority change: Activity refreshed once with "High → Low", and the bundle refetch did not wipe it.

Fix: removed `setMembers([])`, `setMembersLoadedForTaskId(null)`, `setHistory([])`, `setAssigneeEvents([])` and `setActivityLoadedForTaskId(null)` from the bundle sync in `TaskDetailDialog.tsx`, with a comment explaining why.
