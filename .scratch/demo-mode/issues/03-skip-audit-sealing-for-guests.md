# 03: Skip audit sealing for guests

**What to build:** Task changes made by anonymous callers are no longer sealed into the global audit hash chain. Task History is still written by the database trigger, so History, Health and Insights are unaffected. Later purges of Demo Workspaces can then never cut the chain (spec §5.8, Q12, C7).

- Every Task write path that seals audit entries (create, create Subtask, update, update Status, delete) takes an `audit` flag that defaults to on. The routes pass "audit unless the caller is anonymous". Services never read the request themselves.
- The audit service, audit routes, purge functions and schema are unchanged.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] An anonymous visitor creates, edits, changes Status of, and deletes Tasks → audit row count unchanged; Task History rows are still written
- [ ] A non-anonymous user's Task edit adds exactly one audit row, and `GET /api/history/audit` reports the chain as valid
- [ ] Existing callers that don't pass the flag keep sealing (default on)
