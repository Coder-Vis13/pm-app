# 02: Workspace settings → Members page (read-only)

**What to build:** Any Workspace Member can open Workspace settings → Members from the sidebar and see who has access: every Member's name, email and Workspace Role, with the Workspace Owner clearly marked. This page is the home for later actions (change Role, Remove, Leave, and Invitations' **Invite members** and pending list). Spec: User Stories 19, 36; Membership and Roles → Frontend.

- Uses the existing "list Workspace Members" endpoint; extend its response only if a field (e.g. email, or which Member is the Owner) is missing.
- Fits the app shell's existing state-based navigation; no new top-level route is needed.
- In a Demo Workspace the list shows the Demo Visitor (as Owner) and the Personas with their Roles.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A sidebar entry opens Workspace settings → Members for the current Workspace
- [ ] The table shows each Member's name, email and Workspace Role; the Workspace Owner is marked
- [ ] API test: the Members list includes email and identifies the Owner (if the response changed)
- [ ] Manual: as a registered user, the page lists yourself as Owner
- [ ] Manual: in a Demo Workspace, the page lists the Demo Visitor and every Persona with their Roles
