# 06: Demo banner & Reset demo

**What to build:** While the session is anonymous, every `/app` page shows a slim banner: "Demo workspace · your changes are private and deleted after 7 days · [Reset demo]". Reset demo asks for confirmation; on confirm it restores the original sample data and switches to the new Atlas (spec §5.3, §5.6, Q10; DM-15, DM-16).

- `POST /api/demo/workspace/reset`, anonymous callers only (otherwise 403): purge the Workspace's data, then seed (same per-Workspace lock as setup). Returns `{ workspaceId, projectId }` with the new IDs. On failure the data is already purged and retrying is safe.
- The confirm dialog reuses the existing sidebar confirm dialog as is (not `window.confirm`, no new dependency). Title "Reset demo?"; message "This deletes all your changes and restores the original sample data. This can't be undone. Your demo is still deleted 7 days after you started."; confirm label "Reset".
- Cancel / Escape / click-outside closes the dialog and changes nothing; this is ignored while resetting. On success, clear the query cache, select the returned Project, and close. On failure, keep the dialog open with the error so pressing Reset retries.
- No Create account button yet (arrives with Authentication).

**Blocked by:** 03, 05

**Status:** ready-for-agent

- [ ] Reset restores fixture counts, including after Atlas was deleted, and returns new IDs
- [ ] Reset reverts persona Workspace Role changes and restores the fixture Workspace name after a `PATCH /api/workspaces/:id` rename
- [ ] Non-anonymous caller → 403
- [ ] After an anonymous visitor's Task edits and then a reset, `GET /api/history/audit` is still valid
- [ ] Manual: the banner shows only for anonymous sessions; Cancel, Escape and click-outside change nothing; Reset resets and shows the new Atlas; a failed reset keeps the dialog open with the error
