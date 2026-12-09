# Membership & Roles: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/auth-demo-invitations/combined-spec.md` (Implementation Phases → Remaining work → 2. Membership & Roles) · Tickets: `issues/NN-*.md`

Scope: the Membership & Roles phase only. Invitations come next, in their own folder, and build on the Members page (02) and the Workspace Role check (01).

**Already in place (not ticketed):** the Project creator becomes its Project Admin (with backfill); Project Admins and Workspace Admins manage Project Members and delete Projects; the Project Members dialog (add, Role select, Remove); the DB trigger that limits Project Members to Workspace Members; listing Workspace Members. Change these only if a ticket's tests expose a gap.

## Next up

None. All Membership & Roles tickets are Done (05 awaits owner manual checks).

## Sequence

Work top to bottom. The order follows every ticket's **Blocked by** line.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Workspace Roles are enforced: a Workspace Viewer can't create Projects](issues/01-enforce-workspace-roles.md) | none | Done |
| 02 | [Workspace settings → Members page (read-only)](issues/02-workspace-members-page.md) | none | Done |
| 03 | [Change a Member's Workspace Role](issues/03-change-workspace-role.md) | 01, 02 | Done |
| 04 | [Remove a Member, or leave a Workspace](issues/04-remove-member-or-leave.md) | 01, 02 | Done |
| 05 | [Workspace switcher that remembers the current Workspace](issues/05-workspace-switcher.md) | 02 | Done |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.

## Progress

- 2026-12-09: Tickets created from the combined spec's Membership & Roles phase. Owner decision: Membership & Roles ships before Invitations.
- 2026-12-09: Started 01 on integration branch `feature/membership-roles`.
- 2026-12-09: 01 Done. `requireWorkspaceRole` is ready for 03/04/Invitations. Manual check passed (owner).
- 2026-12-09: Started 02 on integration branch `feature/membership-roles`.
- 2026-12-09: 02 Done. Sidebar "Members" opens Workspace settings → Members. The members API now returns `is_owner` and reports the Workspace Owner's Role as Admin (so the Project Members dialog also treats the Owner as Admin). Shared `ROLE_LABELS` in `frontend/src/lib/role-labels.ts`. Manual checks pending (owner).
- 2026-12-09: Started 03 on integration branch `feature/membership-roles`.
- 2026-12-09: 03 Done. `PATCH /api/workspaces/:workspaceId/members/:memberUserId` changes a Member's Workspace Role (Workspace Admin only; the Workspace Owner's Role can't be changed). Shared `assertRoleType` in `accessService` and a shared `RoleSelect` component, used on the Members page and in the Project Members dialog. A non-Owner Admin can demote themselves. Manual checks pending (owner). The pre-existing failure in `demo.test.ts` ("seeded Project's Health is no worse than before ticket 24") is date-dependent and not caused by 03.
- 2026-12-09: Started 04 on integration branch `feature/membership-roles`.
- 2026-12-09: 04 Done. `DELETE /api/workspaces/:workspaceId/members/:memberUserId` removes a Member or lets them leave (Owner can't). Cascade removes Project memberships and Task assignments in that Workspace only; Task History stays. Members page has Remove (with confirm) and Leave Workspace; after leaving you land in the Workspace you own (`pickCurrentWorkspace`). Known gaps: the cascade is several Supabase calls, not one transaction (ticket 05 could fold it into an RPC); `as WorkspaceMemberRow` cast in `workspace-members.ts`. Manual checks pending (owner).
- 2026-12-09: Started 05 on integration branch `feature/membership-roles`.
- 2026-12-09: 05 Done. Sidebar `WorkspaceSwitcher` (name only with one Workspace, a select with several). `pickCurrentWorkspace` takes the remembered id; the choice is stored in `localStorage` under `current-workspace:<userId>` (`recallWorkspace`/`rememberWorkspace`, tolerant of blocked storage). A stale remembered id falls back to the user's own Workspace. Switching returns to Home; Home now follows the picked Workspace. Not done: the cascade-as-RPC from 04. `tsc`/`eslint` could not run in the worktree (no node_modules); unit tests pass. Manual checks pending (owner).
