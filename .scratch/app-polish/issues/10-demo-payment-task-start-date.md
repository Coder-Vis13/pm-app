# 10: The demo payment Task doesn't start after its own history

**What to build:** The sample data agrees with itself on a Task a visitor is likely to open.

Found on the live app (2026-12-25): "Resolve payment-service integration" shows a start date of 24 Oct, but its Insight timeline begins on 23 Sept.

**Cause:** in `backend/src/demo/demoData.ts` the Task has no `start_date`, so it falls back to `created_at` (1 August in the fixture). Its history begins on 1 July.

**Quick fix:** give that Task `start_date: "2026-07-01T09:00:00.000Z"`, matching its first history entry. Do not change its history or `created_at`, and do not audit other Tasks here.

An existing demo keeps the old date until it is reset.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] In a new demo, the Task's start date is the same day its timeline begins
- [x] The demo tests give the same results as before the change
