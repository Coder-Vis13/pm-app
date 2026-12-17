# 39: `verifyAuditChain` checks the whole chain

**What to build:** Verifying the Audit Chain covers every entry, not just the first 1,000. A tampered entry past entry 1,000 is detected, and `checked` reports the true count.

- Found while investigating 38 (2026-12-17). `verifyAuditChain` loads the whole log in one query, and PostgREST returns at most 1,000 rows (`max_rows = 1000` in `supabase/config.toml`; the hosted default is the same). So verification silently stops after 1,000 entries and can report the chain valid when it isn't.
- Fix: read the chain in pages in order (for example by `created_at`, resuming after the last entry read) and carry the expected previous hash across pages. Keep the existing result shape (`valid`, `checked`, `brokenAt`).
- A test with a page size smaller than the chain's length must prove that verification continues across pages and detects a broken link on a later page. Make the page size injectable or configurable so the test needs no thousand rows.
- Heads-up: a long-lived local database has thousands of entries broken by the old insights tests (see 38), so once this lands it reports broken until the local stack is reset with `supabase db reset`. That wipes local data, so ask the owner first.

**Blocked by:** 38 (the insights tests must stop breaking the chain first, or the suite turns red)

**Status:** done

- [x] Verification reads the chain in pages and checks every entry
- [x] `checked` equals the number of entries verified, even beyond 1,000
- [x] A test proves verification continues across pages and finds a broken link on a later page
- [x] The `/api/history/audit` response keeps its shape
- [x] Full backend suite passes on an empty database

## Comments
