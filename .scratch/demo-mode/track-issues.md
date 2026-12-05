# Demo Mode: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/demo-mode/spec.md` · Tickets: `issues/NN-*.md`

## Next up

**21 — [Colour and UI/UX polish](issues/21-colour-and-ux-polish.md)**: In Progress. Built and code-reviewed on `feature/colour-polish`; only the browser check (before/after screenshots) is left. Ticket 18 (responsive layout) is deliberately deferred until after 21.

## Sequence

Work top to bottom. The order follows every ticket's **Blocked by** line.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Baseline migrations & API test harness](issues/01-baseline-migrations-and-api-test-harness.md) | none | Done |
| 02 | [One-click guest entry into a private Workspace (Identity Foundation)](issues/02-one-click-guest-entry-identity-foundation.md) | 01 | Done |
| 03 | [Skip audit sealing for guests](issues/03-skip-audit-sealing-for-guests.md) | 02 | Done |
| 04 | [Insights recompute on read](issues/04-insights-recompute-on-read.md) | 02 | Done |
| 05 | [Try the demo seeds Atlas Mobile Launch](issues/05-try-the-demo-seeds-atlas.md) | 02, 04 | Done |
| 06 | [Demo banner & Reset demo](issues/06-demo-banner-and-reset.md) | 03, 05 | Done |
| 07 | [Expiry purge verified end-to-end](issues/07-expiry-purge-verified.md) | 05 | Done |
| 08 | [Remove the old in-memory demo](issues/08-remove-old-in-memory-demo.md) | 05 | Done |
| 09 | [Docs & release checklist](issues/09-docs-and-release-checklist.md) | 06, 07, 08 | Done |
| 10 | [Deleting a Task with siblings returns 500](issues/10-fix-delete-task-with-siblings.md) | 09 | Done |
| 11 | [Create Project atomically](issues/11-create-project-atomically.md) | 09 | Done |
| 12 | [Frontend lint clean](issues/12-frontend-lint-clean.md) | 09 | Done |
| 13 | [Deleting a Section with siblings returns 500](issues/13-fix-delete-section-with-siblings.md) | 10 | Done |
| 14 | [Subtask changes show stale data on the parent Task](issues/14-fix-stale-subtasks-after-delete.md) | 12 | Done |
| 15 | [Activity history is wiped when moving to an uncached task](issues/15-fix-activity-wiped-on-task-switch.md) | 12 | Done |
| 16 | [Redesign the landing page for recruiters](issues/16-landing-page-redesign.md) | 17 | Done |
| 17 | [Visual polish: brand palette, status colours and subtle motion](issues/17-visual-polish-palette-and-motion.md) | none | Done |
| 18 | [Minimal responsive layout](issues/18-minimal-responsive-layout.md) | none | Not Started |
| 19 | [Project overview always shows "0 members"](issues/19-fix-project-member-count.md) | none | Done |
| 20 | ["Edit team" on the project overview does nothing](issues/20-edit-team-dialog.md) | none | Done |
| 21 | [Colour and UI/UX polish: identity colours, Insight icons and clearer selection](issues/21-colour-and-ux-polish.md) | none | In Progress |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.
3. Set it to **In Progress** here before writing any code. When every acceptance criterion in its ticket file is checked, set it to **Done**.
4. Update **Next up** whenever a status changes.

## Progress

- **Done:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 19, 20
- **Remaining:** 21, then 18 (deferred)
