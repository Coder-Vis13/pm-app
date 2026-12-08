# 01: Workspace Roles are enforced: a Workspace Viewer can't create Projects

**What to build:** Workspace Roles start to mean something. A Workspace Viewer can view every Project in the Workspace but can't create one; Workspace Editors and Admins (incl. the Workspace Owner) can, and become the new Project's Admin. The frontend knows the current user's Workspace Role and hides or disables **New project** for a Workspace Viewer. Spec: User Stories 52–54; Membership and Roles → Workspace Roles become enforced, Role table; Testing Decisions → Membership.

- Add one reusable "require Workspace Role" access check built on the existing Role ranking, with the Workspace Owner always counting as Admin. Tickets 03 and 04 (and Invitations) reuse it for Admin-only actions.
- The Project create path uses it (minimum Workspace Editor).
- Expose the caller's Workspace Role to the frontend (e.g. alongside the Workspace list), so the UI can gate actions without guessing.
- Cover Project access rules that exist already but have no tests yet; fix anything the tests reveal.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] API test: a Workspace Viewer creating a Project gets 403
- [x] API test: a Workspace Editor and a Workspace Admin can each create a Project and are listed as its Project Admin
- [x] API test: the Workspace Owner counts as Admin for the new check
- [x] API test: a Workspace Admin who is only an implicit Project Viewer can manage that Project's Members, but can't edit its Tasks
- [x] API test: a Workspace Member with no Project Role can view the Project, but can't edit its Tasks or be made an Assignee
- [x] The frontend receives the caller's Workspace Role; **New project** is hidden or disabled for a Workspace Viewer
- [ ] Manual: as a Workspace Viewer (role set via SQL), New project is unavailable; as Editor it works

## Comments

- 2026-12-09: Done on `feature/membership-roles` (d98c74d, 36d8fcd; review fixes ebc0d21, 4af7af4).
  - `requireWorkspaceRole(userId, workspaceId, minRole)` in `backend/src/services/accessService.ts`; Owner-as-Admin lives in `effectiveWorkspaceRole`. Tests: `backend/test/roles.test.ts`.
  - `GET /api/workspaces` returns each Workspace's `role`; the sidebar's New project (+) shows only for Editor/Admin (`frontend/src/lib/workspace-roles.ts`).
  - Fix found by tests: assigning a non-Project-Member returned 500 after bumping `updated_at`; now 400 "Only Project Members can be Assignees", before any write.
  - Not covered: sidebar component test (frontend tests have no DOM env). The Manual box is still open for the owner. Note the sidebar uses the first (oldest) Workspace until ticket 05, so test with a user whose first Workspace is the one where they're a Viewer.
  - Pre-existing, unrelated failure: `backend/test/demo.test.ts` "Health is no worse than before ticket 24" (fails on cd30af2 too).
