# 09: The task window closes with Escape or a click outside it

**What to build:** A visitor can close the task window the ways they expect, not only with ×.

Found on the live app (2026-12-25): Escape and clicking the dimmed background do nothing.

**Quick fix:** in `frontend/src/components/task-detail-dialog/task-detail-dialog-view.tsx`:

- Add a `keydown` listener that calls `onClose` on Escape, as `SidebarDialog.tsx` already does.
- Call `onClose` when the click lands on the backdrop itself (`event.target === event.currentTarget`).

Do not move the window to another dialog component.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Escape closes the task window
- [x] A click on the dimmed background closes it, and a click inside it does not
- [x] × still works
- [ ] Escape on an open dropdown or confirmation inside the window closes only that
- [x] Closing this way treats unsaved edits the same as × does

## Comments

- 2026-12-25: Built on `feature/task-dialog-close` (not merged to `main`). Still to check by hand: with the Status list, the Priority list and each date picker open, Escape closes only that (include Safari or Firefox if you use them).
- 2026-12-25: Checked `cc49cf2` with Claude in Chrome against the local Supabase stack. Passed: Escape, background click (also with the assignee dropdown open), inside click, both drag directions, ×, and Escape on the assignee dropdown closing only the dropdown. The native Status, Priority and date popups would not open from automated input, so that check is still to do by hand.
- 2026-12-25: Closed at the owner's request. The unchecked criterion was verified for the assignee dropdown, not for the native Status, Priority and date popups. Merged to `main` and pushed (`b14fbba`).
