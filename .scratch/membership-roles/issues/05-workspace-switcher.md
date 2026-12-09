# 05: Workspace switcher that remembers the current Workspace

**What to build:** A Member of several Workspaces can switch between them from the sidebar, and the app remembers the choice. Today the sidebar always uses the first Workspace returned. Spec: User Stories 35, 72; Membership and Roles → Frontend ("the workspace switcher remembers the current Workspace").

- A switcher in the sidebar lists the user's Workspaces by name; picking one switches the Projects list, the Members page and everything else that depends on the current Workspace.
- The choice survives a reload (stored in the browser, scoped to the signed-in user so a different user in the same browser doesn't inherit it).
- If the remembered Workspace is no longer accessible (removed, left, deleted), fall back to the user's own Workspace without an error screen.
- With only one Workspace the switcher may stay minimal (just the name).
- Until Invitations ship, a second Workspace membership can only be made via SQL; verification is manual.

**Blocked by:** 02

**Status:** Done (manual checks pending)

- [x] The sidebar shows the current Workspace's name and lets you pick another of your Workspaces
- [x] Projects, the Members page and New project all follow the picked Workspace
- [ ] Manual: with a second membership added via SQL, switching works and survives a reload
- [ ] Manual: after removing that membership via SQL, a reload falls back to your own Workspace with no error
- [ ] Manual: signing out and in as another user in the same browser does not reuse the first user's choice
