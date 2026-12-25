# App Polish: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file.

Source: a check of the live app as a first-time visitor (2026-12-25), and a look at why it feels slow. There is no spec. Each ticket holds its own findings and decisions.

**Decision (owner, 2026-12-25):** the database stays in Seoul. Moving it to Singapore would take too much work and time.

## Next up

**No App Polish tickets remain.** 10 is Done: merged to `main` and pushed.

09 is Done (closed by the owner): merged to `main` and pushed.

06 is Done: merged to `main` and live.

03 and 05 are Done: merged to `main` and live. On the live app, a Section's Task list loads in a median 0.57 s, down from 1.04 s. The project overview showed no measurable improvement (see 05).

Demo Mode 18, 01, 02, 04 and 08 are Done and live.

## Sequence

Work top to bottom. Tickets are listed in the order to do them, not by number.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| Demo Mode 18 | [Minimal responsive layout](../demo-mode/issues/18-minimal-responsive-layout.md) | none | Done |
| 02 | [Dropdowns show proper labels](issues/02-dropdowns-show-proper-labels.md) | none | Done |
| 08 | [Sidebar "…" menus show on touch screens](issues/08-sidebar-menus-on-touch.md) | none | Done |
| 04 | [Insights load alongside the project overview](issues/04-insights-load-alongside-overview.md) | none | Done |
| 05 | [Faster page data](issues/05-faster-page-data.md) | none | Done |
| 03 | [A new Task appears as soon as it's saved](issues/03-new-task-appears-when-saved.md) | none | Done |
| 01 | [Back and refresh keep your place](issues/01-back-and-refresh-keep-your-place.md) | none | Done |
| 06 | [Pages start loading on hover](issues/06-pages-start-loading-on-hover.md) | 01 | Done |
| 09 | [The task window closes with Escape or a click outside it](issues/09-task-dialog-escape-and-outside-click.md) | none | Done |
| 10 | [The demo payment Task doesn't start after its own history](issues/10-demo-payment-task-start-date.md) | none | Done |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.
3. Set it to **In Progress** here before writing any code. When every acceptance criterion in its ticket file is checked, set it to **Done**.
4. Update **Next up** and **Progress** whenever a status changes. For Demo Mode 18, update the Demo Mode tracker too.

## Progress

- **Done:** Demo Mode 18, 02, 08, 04, 03, 05, 01, 06, 09, 10
- **In Progress:** none
- **Remaining:** none
