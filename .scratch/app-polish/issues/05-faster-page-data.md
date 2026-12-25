# 05: Faster page data

**What to build:** Opening a Section, the app itself or a project overview takes less time, because the backend asks the database for unrelated things together instead of one after another.

Why (2026-12-25): the backend is in Singapore and the database in Seoul, so each read costs roughly 0.15 to 0.19 seconds. Opening a Section's Task list makes 6 reads in a row.

- **Section Task list:** about 3 rounds instead of 6. First the access check. Then the Section check together with the Tasks. Then Assignees, Subtasks and Dependencies together.
- **Workspace list:** read owned Workspaces and memberships together.
- **Project overview:** read the last-updated time together with the other data.
- **Permission checks still finish before any of the requested data is read.** Don't run them alongside it.
- Responses stay exactly the same, including the errors for a missing Section or no access.

**Decision (owner, 2026-12-25):** the database stays in Seoul. Moving it to Singapore would take too much work and time, so don't propose it here.

Out of scope: database structure, caching on the server, and combining endpoints.

**Blocked by:** None (can start immediately)

**Status:** done (live)

- [x] The Section Task list needs at most 3 rounds of reads (4 for someone who only has access through the Workspace, whose access check takes two)
- [x] The Workspace list and project overview each need at least one round fewer
- [x] Access checks still complete before any Project data is read
- [x] Existing tests pass unchanged, and tests cover no access and a Section from another Project for the Section Task list
- [x] Before and after times on the live app for all three are recorded in the comments, from several runs each
- [x] Full backend suite and build pass

## Comments

- 2026-12-25: **"before" times on the live app** (old version, `main` at `4659171`; Chrome, existing demo). Request times in milliseconds, as the browser measured them:

  | Run | Workspace list | Project overview | Section Task list |
  |---|---|---|---|
  | 1 | 1009 | 1162 | 1025 |
  | 2 | 402 | 1010 | 1726 |
  | 3 | 387 | 1053 | 1017 |
  | 4 | 464 | 983 | 1281 |
  | 5 | 376 | 1195 | 1042 |
  | **Median** | **402** | **1053** | **1042** |

  - **To repeat for "after":** load `/app` fresh, wait 6 s, click the Atlas card, wait 5 s, expand the Project in the sidebar, open Build & Test, wait 4 s. Then read `duration` from `performance.getEntriesByType('resource')` for `/api/workspaces`, `.../overview-core` and `/api/tasks/project/:id/section/:id`. Five runs, compare medians.
- 2026-12-25: **built and code-reviewed** on `feature/faster-page-data` (`36ca2d4`, `797bbb7`). Not merged to `main` or live yet, so the "after" times are still to do.
  - **Rounds of reads:** Section Task list 6 to 3 (7 to 4 through the Workspace), Workspace list 2 to 1, project overview 4 to 3.
  - **Checks:** backend typecheck and build pass, and all 219 backend tests, on a local stack.
  - **Small differences:** if two reads fail at once, the 500 message may come from the other one. The overview's last-updated time is read alongside the Tasks, so a change landing mid-request could make them differ until the next fetch.
- 2026-12-25: **"after" times on the live app** (`main` at `426bc82`; same method as "before"). Milliseconds:

  | Run | Workspace list | Project overview | Section Task list |
  |---|---|---|---|
  | 1 | 614 | 643 | 567 |
  | 2 | 263 | 1433 | 575 |
  | 3 | 472 | 1320 | 570 |
  | 4 | 565 | 1343 | 551 |
  | 5 | 257 | 1377 | 529 |
  | **Median** | **472** (402 before) | **1343** (1053 before) | **567** (1042 before) |

  - **Section Task list: clearly faster**, about 46% off the median, and steady between runs.
  - **Project overview: no improvement shown.** Five more runs gave 1077, 2114, 836, 796 and 1415 (median 1077; all ten together about 1330). The code does one round fewer, but the overview loads at the same moment as three other requests (Insights, metrics, members), and all four slow down together in the slow runs. The likely cause is load on the server or database, not confirmed.
  - **Workspace list: inconclusive.** Five more runs gave 677, 254, 251, 253 and 292 (all ten together: median about 280).
