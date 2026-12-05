# 20: "Edit team" on the project overview does nothing

**What to build:** The **Edit team** button in the project overview header should open a dialog where a Project Admin (or Workspace Admin) manages the Project's Members: change a Member's Project Role, remove a Member, and add a Workspace Member who isn't on the Project yet. In the demo this is how the visitor adds the fifth persona (Noah) to Atlas (DM-12, DM-13, edge case 13).

- Found 2026-12-05. Cause: `ProjectOverviewHeader` renders the button with no `onClick`.
- The backend already has `POST /api/projects/:projectId/members` (upsert, so it also changes a Role) and `DELETE /api/projects/:projectId/members/:memberUserId` (also removes that Member's Assignee rows in the Project). The frontend wrappers exist in `api/project.ts` but nothing calls them.
- Missing: a way to list the Workspace's Members to pick from. Add a read-only `GET /api/workspaces/:workspaceId/members` (any Workspace Member may read it). This is a minimal slice of the Invitations feature's workspace-member routes; the Members page, inviting and Workspace Role changes stay with Invitations.
- `addProjectMember` answers 400 (not 500) for an unknown Role or a user who isn't a Workspace Member (the DB trigger `check_project_member_workspace` already blocks the insert).
- The caller can't change their own Role or remove themselves in the dialog, so they can't lock themselves out of managing the Project. Callers who can't manage the Project see the list read-only.
- Removing a Member refreshes Task caches, because their Assignee rows go too.

**Blocked by:** none

**Status:** done

- [x] Edit team opens a dialog listing the Project Members with their Roles
- [x] A Project Admin can change a Role, remove a Member, and add a Workspace Member
- [x] The header member count and Task assignees update after a change
- [x] `GET /api/workspaces/:workspaceId/members` is tested (Member reads it; non-Member gets 403)
- [x] Adding a non-Workspace-Member or an unknown Role returns 400 (tested)
- [x] Backend tests, `npm run lint` (0/0) and `npm run build` pass
- [x] Checked in the browser

## Comments

**2026-12-05: fixed.** New `ProjectMembersDialog` (`frontend/src/components/project-overview/`) opens from **Edit team**. It reads the Project Members under the shared `projectMembers` key and the Workspace Members under a new `workspaceMembers` key. Adding a Member and changing a Role both go through `POST /api/projects/:projectId/members` (an upsert); removing uses `DELETE`, then the Task caches refresh. The caller's own row is read-only. Backend: new `GET /api/workspaces/:workspaceId/members` (`listWorkspaceMembers`), and `addProjectMember` answers 400 for an unknown Role or a non-Workspace-Member (`backend/test/members.test.ts`; full suite 96/96). Checked in the browser against the local dev servers: added Noah Kim to Atlas, set him to Viewer, removed him. The header count went 5 → 6 → 5 and there were no console errors.
