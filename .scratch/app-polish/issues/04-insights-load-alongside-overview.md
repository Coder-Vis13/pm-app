# 04: Insights load alongside the project overview

**What to build:** The Insights on a project overview start loading when the page opens, so they appear about a second sooner.

Found on the live app (2026-12-25): the page waits for the overview (0.9 to 1.4 seconds) before it asks for Insights (1.6 to 2.1 seconds) and Workflow Signals. They don't need anything from it.

- Load them at the same time. Each part shows when it's ready.
- If the overview fails, the page still shows one clear error, not several.
- The first load of a fresh demo computes the Insights. Asking for them at the same time as other data must not compute or store them twice.

Any speed-up is an estimate until measured: record the time from opening the project overview to Insights showing, before and after, in this file's comments.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Insights and Workflow Signals start loading at the same time as the overview
- [x] Each part shows its own loading state and appears when ready
- [x] A failed overview shows one clear error
- [x] A fresh demo still shows its 9 Insights, with no duplicates
- [x] Before and after times on the live app are recorded in the comments
- [x] `npm run lint` (0 errors, 0 warnings), `npm test` and `npm run build` pass in the frontend

## Comments

- 2026-12-25: **built and code-reviewed** on `feature/insights-load-alongside` (`f2ff321`, `92ededf`). Merged to `main` and live since 2026-12-25; live times are below.
  - **Change:** Insights and Workflow Signals start loading with the overview. They are now separate requests, so a slow or failed Workflow Signals total no longer holds back the Insights. Workflow Signals still wait for the Insights, because they count the Members with a Focus Insight.
  - **Duplicates:** overlapping first loads could store Insights twice (18 rows instead of 9 in 2 of 3 local tries). Computes now run one at a time per Project in the backend, with a test. The queue is in memory, so duplicates remain possible if two server instances overlap, for example during a deploy.
  - **Local times, not live:** 3.13 s before and 1.96 s after with live-like delays added (one run each). With no added delay: 200 to 236 ms before, 132 to 212 ms after (three runs each).
  - **Checks:** lint, build and 180 frontend tests pass. Backend typecheck and build pass, and 211 of 212 backend tests; the SMTP mailer test failed because the temporary local stack used another Mailpit port, and passed alone with that port forwarded. Loading and error states were checked in a headless browser and have no committed test.
- 2026-12-25: **"before" times on the live app** (old version, `main` at `e2472b9`; Chrome, existing demo). Time from clicking the Project on Home to each part showing:

  | Run | Overview shows | Insights show |
  |---|---|---|
  | 1 | 1.76 s | 3.92 s |
  | 2 | 1.32 s | 2.33 s |
  | 3 | 1.65 s | 3.14 s |
  | 4 | 1.22 s | 2.54 s |
  | 5 | 1.47 s | 2.64 s |
  | **Median** | **1.47 s** | **2.64 s** |

  - In every run the Insights request started only after the overview had finished.
  - **To repeat for "after":** load `/app` fresh, wait for Home to finish loading, click the Atlas card, and time until the Insights replace "Loading Insights..." (or show with the overview). Five runs, compare medians.
  - Insight cards showing is the end point. Their evidence details load after that, about 0.7 to 1 second later, and this ticket doesn't change that.
- 2026-12-25: **"after" times on the live app** (`main` at `62655d0`; same browser, demo and method):

  | Run | Overview shows | Insights show |
  |---|---|---|
  | 1 | 1.73 s | 1.73 s |
  | 2 | 1.17 s | 1.28 s |
  | 3 | 1.69 s | 1.76 s |
  | 4 | 1.53 s | 1.53 s |
  | 5 | 1.40 s | 1.50 s |
  | **Median** | **1.53 s** | **1.53 s** |

  - **Insights show about 1.1 s sooner: median 2.64 s before, 1.53 s after.** The overview itself is about the same (1.47 s before, 1.53 s after).
  - All three requests now start together. All 9 Insights show, with no errors.
  - The new frontend was confirmed live. The backend change (no duplicate Insights on overlapping first loads) was pushed in the same merge and passed CI, but its deploy was not confirmed separately.
