# 09: Docs & release checklist

**What to build:** The project's docs describe Demo Mode as shipped, and the spec's acceptance checklist is signed off (spec §11).

- Glossary: **Demo Workspace**, **Demo Visitor** and **Persona** were added on 2026-12-04 (after ticket 01). Check they still match what shipped.
- ADR-0002: "Demo via anonymous-auth Demo Workspaces; backend as the sole authorization layer".
- Refresh the database schema doc (e.g. `assignee_event`, nullable `app_user.email`, purge functions, RLS with no policies).
- README: "Try the demo" link and a short architecture note. (The 60-second GIF was dropped on 2026-12-05 as optional polish.)
- Run backend test files one at a time (`--test-concurrency=1` in `backend/package.json`'s `test` script). With files running in parallel, the local Kong gateway sometimes reuses a connection that PostgREST has just closed, so a write gets a 502 and the test fails intermittently (decided 2026-12-04). Frontend lint is out of scope here; see ticket 12.

**Blocked by:** 06, 07, 08

**Status:** done

- [x] Glossary, ADR-0002, schema doc and README updated as above
- [x] Full §10 test suite passes: backend tests, run one file at a time, pass 3 full runs in a row
- [x] §11 checklist ticked: incognito → Try the demo → populated overview with Insights in ~2 s, CRUD persists across reload; a second incognito window is isolated; Reset restores the fixture state; anon-key REST request returns nothing
- [x] §10 manual browser checks done and noted in Comments

## Comments

**2026-12-04 (automated pass, branch `feature/sandbox-demo`, commits 82f5c13..74b170e):**
- Glossary: Demo Workspace, Demo Visitor and Persona match the shipped code, so no change was needed.
- ADR-0002 is at `docs/adr/0002-demo-via-anonymous-auth-demo-workspaces.md`. `backend/src/db_schema.md` was rewritten from the migrations. README has a Try the demo section and an Architecture note.
- Code review findings fixed in 74b170e: the ADR path, glossary vocabulary, the anon-key claim (GRANTs remain; RLS with no policies is what blocks access), the lockdown test's hand-written table list, and the line count.
- §10 suite:
  - Backend: 83/83 on the second full run. The first run had one failure: "simultaneous Task edits … single line" returned a 500 ("invalid response from the upstream server") while creating a Project. That file passed 3× on its own. Probably an intermittent local-stack failure, but the cause is unexplained.
  - Backend typecheck and frontend build pass.
  - Frontend lint fails (14 errors); the failures already exist on `main`.
- Still open, manual:
  - the §11 incognito checks
  - the §10 browser checks
  - recording `docs/assets/demo.gif`
  - filling in the deployed URL in README (currently `TODO-deployed-frontend-url`)

**2026-12-05:** `backend/package.json` `test` script now runs with `--test-concurrency=1`. Three full runs in a row: 83/83 each time (16 s, 15 s, 14 s). Kong logged no "prematurely closed" lines during them, where the 4 parallel runs on 2026-12-04 logged 2.

**2026-12-05 (close-out):** The owner completed the §11 incognito checklist and the §10 manual browser checks. The GIF was dropped from scope and its image slot removed from the README. The deployed URL isn't available yet; the owner will fill in the README link themselves (no ticket). Ticket closed.
