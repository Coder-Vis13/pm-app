# Demo Mode: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/demo-mode/spec.md` · Tickets: `issues/NN-*.md`

## Next up

**02: One-click guest entry into a private Workspace (Identity Foundation)**

## Sequence

Work top to bottom. The order follows every ticket's **Blocked by** line.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Baseline migrations & API test harness](issues/01-baseline-migrations-and-api-test-harness.md) | none | Done |
| 02 | [One-click guest entry into a private Workspace (Identity Foundation)](issues/02-one-click-guest-entry-identity-foundation.md) | 01 | Not Started |
| 03 | [Skip audit sealing for guests](issues/03-skip-audit-sealing-for-guests.md) | 02 | Not Started |
| 04 | [Insights recompute on read](issues/04-insights-recompute-on-read.md) | 02 | Not Started |
| 05 | [Try the demo seeds Atlas Mobile Launch](issues/05-try-the-demo-seeds-atlas.md) | 02, 04 | Not Started |
| 06 | [Demo banner & Reset demo](issues/06-demo-banner-and-reset.md) | 03, 05 | Not Started |
| 07 | [Expiry purge verified end-to-end](issues/07-expiry-purge-verified.md) | 05 | Not Started |
| 08 | [Remove the old in-memory demo](issues/08-remove-old-in-memory-demo.md) | 05 | Not Started |
| 09 | [Docs & release checklist](issues/09-docs-and-release-checklist.md) | 06, 07, 08 | Not Started |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.
3. Set it to **In Progress** here before writing any code. When every acceptance criterion in its ticket file is checked, set it to **Done**.
4. Update **Next up** whenever a status changes.

## Progress

- **Done:** 01
- **Remaining:** 02–09
