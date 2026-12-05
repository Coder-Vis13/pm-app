# 11: Create Project atomically

**What to build:** Creating a Project either saves both the Project and its creator's `project_members` row, or saves neither.

- Found while diagnosing ticket 09's intermittent test failure (2026-12-04). `backend/src/services/projectService.ts` inserts the Project, then inserts its member row in a separate request, with no transaction. When the second insert failed (a local Kong 502 on `POST /rest/v1/project_members`), the result was a Project with no members and a 500 response.
- Agreed approach: one database function (RPC) that does both inserts in a single transaction, called from `projectService`.

**Blocked by:** 09

**Status:** done

- [x] A failing API test shows that when the member insert fails, no Project is left behind
- [x] Project creation goes through one RPC; the test passes
- [x] The full backend suite passes
