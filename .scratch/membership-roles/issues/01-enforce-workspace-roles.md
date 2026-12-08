# 01: Workspace Roles are enforced: a Workspace Viewer can't create Projects

**What to build:** Workspace Roles start to mean something. A Workspace Viewer can view every Project in the Workspace but can't create one; Workspace Editors and Admins (incl. the Workspace Owner) can, and become the new Project's Admin. The frontend knows the current user's Workspace Role and hides or disables **New project** for a Workspace Viewer. Spec: User Stories 52–54; Membership and Roles → Workspace Roles become enforced, Role table; Testing Decisions → Membership.

- Add one reusable "require Workspace Role" access check built on the existing Role ranking, with the Workspace Owner always counting as Admin. Tickets 03 and 04 (and Invitations) reuse it for Admin-only actions.
- The Project create path uses it (minimum Workspace Editor).
- Expose the caller's Workspace Role to the frontend (e.g. alongside the Workspace list), so the UI can gate actions without guessing.
- Cover Project access rules that exist already but have no tests yet; fix anything the tests reveal.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] API test: a Workspace Viewer creating a Project gets 403
- [ ] API test: a Workspace Editor and a Workspace Admin can each create a Project and are listed as its Project Admin
- [ ] API test: the Workspace Owner counts as Admin for the new check
- [ ] API test: a Workspace Admin who is only an implicit Project Viewer can manage that Project's Members, but can't edit its Tasks
- [ ] API test: a Workspace Member with no Project Role can view the Project, but can't edit its Tasks or be made an Assignee
- [ ] The frontend receives the caller's Workspace Role; **New project** is hidden or disabled for a Workspace Viewer
- [ ] Manual: as a Workspace Viewer (role set via SQL), New project is unavailable; as Editor it works
