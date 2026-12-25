# 02: Dropdowns show proper labels

**What to build:** A closed dropdown shows the same wording as its options, never the stored value.

Found on the live app (2026-12-25): the options read correctly, but the closed dropdowns don't. New task shows `to_do` and `medium`, and the Dependencies form in the task detail dialog shows `blocked_by`.

- Check every other dropdown for the same problem, including Role, and fix any that have it.
- Reuse the existing Status and Priority labels rather than writing new ones.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] New task shows "To do" and "Medium" when it opens, and the proper label after each choice
- [x] The Dependencies form shows "Blocked by" and "Blocks"
- [x] Every other dropdown has been checked, and none shows a stored value
- [x] What gets saved is unchanged
- [x] `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass in the frontend

## Comments

- 2026-12-25: **built and code-reviewed** on `feature/dropdown-labels` (`8d53ad1`, `37bfeb6`; not merged to main).
  - **Cause:** a Base UI Select shows the stored value when closed unless it is given `items`. Status and Priority in New task, and the type in the Dependencies form, were missing it. Every other dropdown was already right.
  - **Checks:** headless Chrome with mocked requests, choosing every Status, Priority and dependency type; the create request still sent `in_progress` and `high`. The other dropdowns were checked by reading the code. Lint, build and 184 frontend tests pass.
  - **Left alone (already so before, seen in the code only):** in Edit team, if the person chosen in "Choose a person" is added by someone else before you save, the dropdown could show their id until you choose again.
