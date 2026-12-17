# 38: The insights tests leave the Audit Chain valid

**What to build:** After the full backend suite runs on an empty database, the Audit Chain still verifies. Today the insights tests break it, so every test that checks the chain afterwards fails.

- Found by the new CI job (2026-12-17): "the Audit Chain stays valid after the purge" fails in CI, and on an empty local database in a full run. It passes on a long-lived database only because `verifyAuditChain` reads at most 1,000 rows (see 39).
- Cause: `insights.test.ts` backdates `task_history.created_at` (in `ageInsights` and the 14-day/15-day block) for Tasks whose changes registered users already sealed. Each link's hash covers that timestamp, so this is tampering, and the Audit Chain correctly reports it as broken. The purge is not at fault: the purge tests pass on their own.
- Fix, test-only, no chain code changes: a `backdateHistory` helper in `insights.test.ts` records each row's id and original `created_at` before changing it. Both backdating sites use it. A file-level `afterEach` writes the saved values back, even when a test fails. Restore by saved id and value, not by subtracting the interval, so history rows a test creates after the backdating are untouched.
- The Audit Chain stays as strong as before: nothing is exempted or skipped, and the tests still verify the whole chain.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] The insights tests restore every `created_at` they change, including when a test fails
- [x] After a full run on an empty database, the Audit Chain verifies as valid
- [x] "the Audit Chain stays valid after the purge" passes in a full local run on an empty database and in CI
- [x] The insights tests still pass, with no change to what they assert about Insights
- [x] No change to the Audit Chain code or migrations

## Comments
