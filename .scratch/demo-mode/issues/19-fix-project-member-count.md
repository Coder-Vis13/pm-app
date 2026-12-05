# 19: Project overview always shows "0 members"

**What to build:** The project overview header should show how many Project Members the Project has. The Atlas Mobile Launch demo should not say "0 members" while its tasks are assigned to several people.

- Found on the deployed demo (2026-12-05).
- Cause: the frontend never loads the count. `memberCount` is hard-coded to `0` in `EMPTY_PROJECT_META` (`frontend/src/components/project-overview/ProjectOverviewPage.tsx`), and `ProjectOverviewHeader` shows it as is.
- The backend already serves the members at `GET /api/projects/:projectId/members` (`getProjectMembers` in `frontend/src/api/user.ts`). No backend change is needed.
- Fix: load the members with React Query under a shared `projectMembers` key and pass the count into the header, as the workspace name already is. Use "1 member" for one Member and "members" otherwise.

**Blocked by:** none

**Status:** done

- [x] The Atlas Mobile Launch overview shows its real Project Member count
- [x] The header shows no number while the members are loading, not "0 members"
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser

## Comments

**2026-12-05: fixed.** `ProjectOverviewPage` loads the Project Members under `queryKeys.projectMembers` and passes their count to `ProjectOverviewHeader`, which hides it while loading and says "member" for one. Checked with the local frontend against the deployed API: the Atlas Mobile Launch overview shows "5 members". `npm run build` and `npm run lint` pass. Frontend-only; no backend change.

**2026-12-05: "Updated just now" fixed too.** It was the same kind of placeholder (`updatedMinutesAgo: 0`), so every Project said "Updated just now". `GET /api/metrics/projects/:projectId/overview-core` now returns `lastUpdatedAt`: the latest `updated_at` of the Project's Tasks, soft-deleted ones included so a delete counts, or the Project's `created_at` when it has no Tasks (`backend/test/metrics.test.ts`). The frontend formats it as minutes, hours, days, then a date, and hides the label if the field is missing. The Atlas demo shows "Updated 24 Nov 2026", because the seed backdates its Tasks.
