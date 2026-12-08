# 03: Change a Member's Workspace Role

**What to build:** A Workspace Admin can change another Member's Workspace Role from the Members page, and the new Role takes effect at once (e.g. demoting someone to Viewer stops them creating Projects). The Workspace Owner can never be demoted. Spec: User Stories 21, 37, 40; Membership and Roles → Workspace member endpoints.

- New endpoint to change a Member's Workspace Role, guarded by the "require Workspace Role" check from 01 (Workspace Admin).
- The Owner's Role can't be changed; an unknown Role or a non-Member target is rejected.
- On the Members page, Workspace Admins get a Role select on every row except the Owner's; everyone else sees Roles read-only.
- Works on Personas in a Demo Workspace (the Demo Visitor is its Owner).

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] API test: a Workspace Admin changes a Member's Role; GET Members reflects it
- [ ] API test: a Workspace Editor or Viewer trying to change a Role gets 403
- [ ] API test: changing the Owner's Role gets 403
- [ ] API test: an unknown Role gets 400; a target who isn't a Member gets 404
- [ ] API test: a Member demoted to Viewer then can't create a Project
- [ ] Manual: as Admin, the Role select works and persists across reload; non-Admins see no select
- [ ] Manual: in a Demo Workspace, a Persona's Role can be changed
