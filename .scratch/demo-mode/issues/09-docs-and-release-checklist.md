# 09: Docs & release checklist

**What to build:** The project's docs describe Demo Mode as shipped, and the spec's acceptance checklist is signed off (spec §11).

- Glossary gains **Demo Workspace** (a temporary Workspace owned by an anonymous user, pre-filled with fictional Members; the anonymous owner is the only marker).
- ADR-0002: "Demo via anonymous-auth Demo Workspaces; backend as the sole authorization layer".
- Refresh the database schema doc (e.g. `assignee_event`, nullable `app_user.email`, purge functions, RLS with no policies).
- README: "Try the demo" link, a 60-second GIF, a short architecture note.

**Blocked by:** 06, 07, 08

**Status:** ready-for-agent

- [ ] Glossary, ADR-0002, schema doc and README updated as above
- [ ] Full §10 test suite passes
- [ ] §11 checklist ticked: incognito → Try the demo → populated overview with Insights in ~2 s, CRUD persists across reload; a second incognito window is isolated; Reset restores the fixture state; anon-key REST request returns nothing
- [ ] §10 manual browser checks done and noted in Comments
