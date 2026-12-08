# 04: Remove a Member, or leave a Workspace

**What to build:** A Workspace Admin can remove a Member, and any Member other than the Workspace Owner can leave a Workspace. Removal takes away all of that person's access in the Workspace: their Project memberships and Task assignments there are removed, while their Task History stays. Spec: User Stories 22, 38–40; Membership and Roles → Project access rules (5), Workspace member endpoints.

- New endpoint to remove a Workspace Member: allowed for a Workspace Admin (via the check from 01), or for the Member themselves (leave). The Owner can never be removed or leave.
- The cascade covers only Projects in this Workspace; the person's memberships elsewhere are untouched.
- On the Members page: **Remove** (with a confirmation step) for Admins on every row except the Owner's and their own; **Leave workspace** on your own row when you aren't the Owner. After leaving, you land in another of your Workspaces (your own).
- Works on Personas in a Demo Workspace.

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] API test: a Workspace Admin removes a Member; they disappear from GET Members and lose access to the Workspace's Projects (403)
- [ ] API test: removal also removes their Project memberships and Task assignments in that Workspace, but their Task History remains
- [ ] API test: their membership in another Workspace is unaffected
- [ ] API test: removing the Owner gets 403, also when an Admin tries
- [ ] API test: a Workspace Editor or Viewer removing someone else gets 403; removing themselves (leave) succeeds
- [ ] Manual: Remove asks for confirmation, then the row disappears; Leave workspace takes you to your own Workspace
- [ ] Manual: in a Demo Workspace, removing a Persona also removes them as Assignee from the demo Project's Tasks
