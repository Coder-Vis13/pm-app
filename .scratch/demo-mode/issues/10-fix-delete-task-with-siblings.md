# 10: Deleting a Task with siblings in its Section returns 500

**What to build:** `DELETE` of a Task that shares its Section with other Tasks succeeds instead of returning a 500.

- Found while building ticket 03 (commit e1d33f6). In test setup, deleting a Task whose Section also held a Subtask returned a 500 from a `task_section_position_unique` violation (unique on `section_id, position`, deferrable initially deferred; `supabase/migrations/20260625185918_remote_schema.sql`).
- Suspected: re-positioning the remaining siblings after delete collides on `position`. Cause not confirmed; diagnose first (`backend/src/services/taskService.ts` `deleteTask`).
- `backend/test/audit.test.ts` works around it by deleting a Task alone in its Section. Remove that workaround once fixed.

**Blocked by:** 09

**Status:** done

- [x] A failing API test reproduces the 500 when deleting a Task that has siblings (including a Subtask) in its Section
- [x] Root cause identified and fixed; the test passes and remaining siblings keep valid, unique positions
- [x] The workaround in `audit.test.ts` is removed and the full backend suite passes

## Comments

Fixed on `demo-mode/10-delete-task-siblings` (bb23d8a, af682ff). Root cause: a soft-deleted Task kept its `position`, and `task_section_position_unique` covers deleted rows, so closing the gap (and appending after deleting the last Task) collided with it at commit. Migration `20261205120000_release_deleted_task_position.sql` nulls a Task's position on soft delete, backfills existing deleted Tasks without writing Task History, and keeps the held position in the delete's History snapshot. Backend suite: 86/86.

Follow-up not done here: Sections have the same design (`section_project_position_unique` covers deleted rows), so deleting a Section with siblings likely fails the same way.
