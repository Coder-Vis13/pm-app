# Membership & Roles: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/auth-demo-invitations/combined-spec.md` (Implementation Phases → Remaining work → 2. Membership & Roles) · Tickets: `issues/NN-*.md`

Scope: the Membership & Roles phase only. Invitations come next, in their own folder, and build on the Members page (02) and the Workspace Role check (01).

**Already in place (not ticketed):** the Project creator becomes its Project Admin (with backfill); Project Admins and Workspace Admins manage Project Members and delete Projects; the Project Members dialog (add, Role select, Remove); the DB trigger that limits Project Members to Workspace Members; listing Workspace Members. Change these only if a ticket's tests expose a gap.

## Next up

02 (no blockers). After 02: 03, 04, 05 are all unblocked.

## Sequence

Work top to bottom. The order follows every ticket's **Blocked by** line.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Workspace Roles are enforced: a Workspace Viewer can't create Projects](issues/01-enforce-workspace-roles.md) | none | Done |
| 02 | [Workspace settings → Members page (read-only)](issues/02-workspace-members-page.md) | none | In Progress |
| 03 | [Change a Member's Workspace Role](issues/03-change-workspace-role.md) | 01, 02 | Not Started |
| 04 | [Remove a Member, or leave a Workspace](issues/04-remove-member-or-leave.md) | 01, 02 | Not Started |
| 05 | [Workspace switcher that remembers the current Workspace](issues/05-workspace-switcher.md) | 02 | Not Started |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.

## Progress

- 2026-12-09: Tickets created from the combined spec's Membership & Roles phase. Owner decision: Membership & Roles ships before Invitations.
- 2026-12-09: Started 01 on integration branch `feature/membership-roles`.
- 2026-12-09: 01 Done. `requireWorkspaceRole` is ready for 03/04/Invitations. Manual check passed (owner).
- 2026-12-09: Started 02 on integration branch `feature/membership-roles`.
