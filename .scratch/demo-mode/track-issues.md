# Demo Mode: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/demo-mode/spec.md` · Tickets: `issues/NN-*.md`

## Next up

**37, 38 and 39 are Done** (37 and 38 were found by the new CI job, `.github/workflows/backend-tests.yml`, and both needed it to go green; the README badge goes in once CI passes). 18 is Done on `feature/responsive-layout` (not yet merged to main). No Demo Mode tickets remain; next work is in the [App Polish tracker](../app-polish/track-issues.md). 23 was dropped (owner decision, 2026-12-08). 21 is Done: the owner closed it without its browser check (2026-12-08). 32 is Done on `feature/landing-screenshots`, based on `feature/holds-up-n-tasks`. 30 was dropped (owner decision, 2026-12-08). 29 is Done on `feature/holds-up-n-tasks`, based on 28's branch. 28 is Done, including its follow-ups (accepted 2026-12-08), on `feature/evidence-status-timeline`, which is based on 36's branch, then 27's `feature/see-the-evidence`, then 26's `feature/insight-baseline-comparison`, then 35's `feature/focus-card-wording`, then 34's `feature/insight-done-marker`, then 33's `feature/same-data-same-insights`, then 25's `feature/insights-update-after-change` (none merged to main).

Previously:
**21 — [Colour and UI/UX polish](issues/21-colour-and-ux-polish.md)**: Done. Built and code-reviewed on `feature/colour-polish`. Ticket 18 (responsive layout) was deferred until after 21. 22 is Done on `feature/demo-subtask-sections` (not yet merged to main). 23 (fuller demo data) is Dropped; it was built and code-reviewed on `feature/demo-atlas-sections` (based on 22's branch).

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
| 16 | [Redesign the landing page](issues/16-landing-page-redesign.md) | 17 | Done |
| 17 | [Visual polish: brand palette, status colours and subtle motion](issues/17-visual-polish-palette-and-motion.md) | none | Done |
| 18 | [Minimal responsive layout](issues/18-minimal-responsive-layout.md) | none | Done |
| 19 | [Project overview always shows "0 members"](issues/19-fix-project-member-count.md) | none | Done |
| 20 | ["Edit team" on the project overview does nothing](issues/20-edit-team-dialog.md) | none | Done |
| 21 | [Colour and UI/UX polish: identity colours, Insight icons and clearer selection](issues/21-colour-and-ux-polish.md) | none | Done |
| 22 | [Demo Subtasks sit in their parent's Section](issues/22-demo-subtasks-in-parent-section.md) | none | Done |
| 23 | [Every Atlas Section shows 5–8 Tasks](issues/23-populate-atlas-sections.md) | 22 | Dropped |
| 24 | [Demo shows 8–12 Insights, with Waiting ones from Isolation Forest](issues/24-demo-shows-more-insights.md) | none | Done |
| 25 | [Insights update straight after a change](issues/25-insights-update-after-change.md) | none | Done |
| 33 | [Identical data gives identical Insights](issues/33-same-data-same-insights.md) | none | Done |
| 34 | [Insight cards show when their Task is Done](issues/34-done-marker-on-insight-cards.md) | none | Done |
| 35 | [Focus card no longer says "recently"](issues/35-focus-card-wording.md) | none | Done |
| 26 | [Each Insight card compares with the Project's typical value](issues/26-insight-baseline-comparison.md) | none | Done |
| 27 | ["See the evidence" panel: comparison bars and how it was found](issues/27-see-the-evidence-panel.md) | 26 | Done |
| 36 | [The project overview reads clearly to a first-time visitor](issues/36-overview-clarity.md) | 27 | Done |
| 28 | [Status timeline inside "See the evidence"](issues/28-evidence-status-timeline.md) | 27 | Done |
| 29 | ["Holds up N Tasks" and most-blocking Insights first](issues/29-holds-up-n-tasks.md) | 34 | Done |
| 30 | ["Finish these first"](issues/30-finish-these-first.md) | 29 | Dropped |
| 31 | [Atlas has three fuller Sections that tell the launch story](issues/31-three-fuller-atlas-sections.md) | 24 | Done |
| 32 | [Landing page screenshots match the current demo](issues/32-refresh-landing-screenshots.md) | 25–29, 31, 33–36 | Done |
| 37 | [Atlas stays Healthy on every day of the week](issues/37-atlas-healthy-every-day.md) | none | Done |
| 38 | [The insights tests leave the Audit Chain valid](issues/38-insights-tests-keep-audit-chain-valid.md) | none | Done |
| 39 | [`verifyAuditChain` checks the whole chain](issues/39-verify-audit-chain-pages.md) | 38 | Done |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.
3. Set it to **In Progress** here before writing any code. When every acceptance criterion in its ticket file is checked, set it to **Done**.
4. Update **Next up** whenever a status changes.

## Progress

- **Done:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 31, 32, 33, 34, 35, 36, 37, 38, 39
- **Dropped:** 23, 30
- **Remaining:** none (current work is in the App Polish tracker)
