# 13: Deleting a Section with siblings returns 500

**What to build:** Deleting a Section that has Sections after it, and adding a Section after deleting the last one, both succeed instead of returning a 500. Same cause and same fix shape as ticket 10.

- Cause (confirmed): a soft-deleted Section keeps its `position`, and `section_project_position_unique` (`project_id, position`, deferred) covers deleted rows. `compact_section_positions` then moves the next sibling onto the deleted Section's position, and `createSection` (`backend/src/services/sectionService.ts`) gives a new Section the deleted last Section's position, since both only look at non-deleted rows.
- Live is affected today: one Project has a deleted Section still holding position 5 after 4 active Sections, so adding a Section there fails.
- Unlike `task.position`, `section.position` is NOT NULL.

**Approach (agreed):** mirror ticket 10's migration `supabase/migrations/20261205120000_release_deleted_task_position.sql` in one new, re-runnable migration:
1. Drop NOT NULL on `section.position`.
2. `release_section_position()` sets `new.position := null`; `release_section_position_trigger` runs before `update of is_deleted` when it goes false → true. Its own function, not `release_task_position`.
3. Backfill `position = null` on deleted Sections still holding one. Section has no history trigger, and the `is_deleted` triggers don't fire on already-deleted rows.

No TypeScript changes: `Section.position` stays `number`, since the API never returns deleted Sections. Out of scope: Tasks detached to unsectioned keep their old positions and may duplicate unsectioned positions.

**Docs:**
- `backend/src/db_schema.md`: `section` `position int` (NULL once soft-deleted); add the trigger row.
- `docs/glossary.md`: add to **Task** "A deleted Task keeps its Task History but drops out of its Section's order; it is never restored." and to **Section** "A deleted Section drops out of its Project's order; it is never restored."

**Blocked by:** 10

**Status:** done

- [x] New `backend/test/sections.test.ts` fails first with 500 for: deleting a Section with following siblings (expect remaining `{B: 1, C: 2}`), and adding a Section after deleting the last (expect `{A: 1, C: 2}`)
- [x] A test confirms a deleted Section keeps its row (`is_deleted`, `deleted_at`, `position` NULL) and its Task is unsectioned with its Task History intact
- [x] Migration fixes both; active Sections keep their relative order; backfill verified on local; the full backend suite passes
- [x] `db_schema.md` and `glossary.md` updated

## Comments

Fixed in 5f2527c (migration `20261205130000_release_deleted_section_position.sql`, `backend/test/sections.test.ts`). Backend suite: 89/89. Pushed to live together with ticket 10's migration on 2026-12-05: live now has no deleted Task or Section holding a position, Task History unchanged at 600 rows, and local and live migration lists match.
