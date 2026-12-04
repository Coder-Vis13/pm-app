# 08: Remove the old in-memory demo

**What to build:** The demo now runs entirely on the real backend, so the old in-memory re-implementation is deleted. The demo fixtures remain only as seed input (spec DM-23).

- Delete the demo data service, the demo-mode middleware, the global `isDemoMode` request type and every `isDemoMode` branch in the routes, the demo config, and demo-only Insight/analytics/metrics helpers.
- Frontend: remove `VITE_DEMO_MODE`, `VITE_USER_ID` and the hard-coded demo user ID in the API client.
- Behaviour for real and anonymous users is unchanged.

**Blocked by:** 05

**Status:** ready-for-agent

- [ ] No `isDemoMode`, `x-demo-mode`, `X-User-Id`, `VITE_DEMO_MODE`, `VITE_USER_ID` or `demoDataService` remains in the codebase
- [ ] The fixture file is still present and used only by the seed service
- [ ] Backend and frontend build with no type errors; the full test suite passes
- [ ] Manual: Try the demo still lands on a populated Atlas
