# 04: Insights recompute on read

**What to build:** Opening a Project's overview always shows current Insights. Reading a Project's Insights returns the stored ones if the newest is under 15 minutes old; otherwise (none stored, or stale) it runs the real Insight pipeline and returns the result. This applies to every Project, demo or real (spec §5.9, Q7, C10; DM-11).

- Reuse the existing, currently unused 15-minute freshness constant and check.
- Access level for reading stays `viewer`. `POST …/compute` is kept unchanged as a manual force-refresh.
- If a compute fails, only the Insights request errors (500); the next read retries.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] A Project with no stored Insights: the first `GET` computes and returns them, and they are stored
- [ ] A second `GET` within 15 minutes returns the same rows (same `computed_at`)
- [ ] After backdating the newest row's `computed_at` by ≥ 15 minutes, a Task edit that should change an Insight shows up in the next `GET`
- [ ] `POST …/compute` still works
- [ ] A Viewer of the Project can read Insights
