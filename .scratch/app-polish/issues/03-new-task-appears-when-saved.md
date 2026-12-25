# 03: A new Task appears as soon as it's saved

**What to build:** When someone creates a Task, it's already in the list when the New task dialog closes.

Found on the live app (2026-12-25): the dialog closed, but about 2 seconds later the Section still showed the old list and count, with no message. It looks as if the Task wasn't saved, which invites creating it twice.

- Add the saved Task to the list from the server's reply, then refresh in the background as today. Don't show a Task that the server hasn't saved.
- The Section's task count, remaining count and Status tab counts change with it.
- On a Status tab that the new Task doesn't belong to, the list doesn't show it, but the counts still update.
- The same goes for a new Subtask in the task detail dialog, and for the parent's Subtask count.
- While saving, the button shows that it's working and can't be pressed twice.

**Blocked by:** None (can start immediately)

**Status:** done (on `feature/new-task-appears`, live since 2026-12-25)

- [x] A new Task is in the Section's list, and the counts include it, when the dialog closes
- [x] The background refresh causes no flicker, duplicate row or change of order
- [x] A new Subtask and its parent's count appear the same way
- [x] If saving fails, the dialog stays open with its text and an error, and nothing is added to the list
- [x] Pressing Create twice quickly creates one Task
- [x] `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass in the frontend

## Comments

- 2026-12-25: **built and code-reviewed** on `feature/new-task-appears` (`92b545b`, `507e2a3`), frontend only. Not tried on the live app or against the real backend.
  - **Checks:** lint 0 errors and 0 warnings, all 205 frontend tests, and the build pass.
  - **Checked by hand-run scripts, not committed tests:** the dialog staying open with its text after a failed save, and the button and its spinner. They ran the real Section page against a fake API. A committed test would need jsdom.
  - **Counts:** if a refresh lands during the save, a count can be one too low until the next refresh. It never goes too high.
- 2026-12-25: **two older bugs fixed on the same branch** (`e4ba2fc`). Existing checks pass (205 frontend tests, 212 backend tests, lint, builds). No new tests, at the owner's request, and not tried in a browser.
  - **Ignored fields:** "Create task" now saves the chosen Assignee. The Subtask form no longer shows Status and Assignee: the server starts a Subtask as To do with its parent's first Assignee.
  - **Duplicates:** if the audit entry or a Subtask's inherited Assignee fails after the Task is saved, the backend logs it and still reports the Task as created.
  - **Accepted, won't fix:** if the connection drops just as a Task is saved, someone could still create it twice.
