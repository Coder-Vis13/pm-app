# 01: Invite members by email (Admin sends, per-email results)

**What to build:** A Workspace Admin opens Workspace settings → Members → **Invite members**, enters one or more emails and a Workspace Role (default Editor), and sends. Each address gets a pending Invitation and an email with a unique, email-bound link, and the dialog shows what happened to each address. Spec: User Stories 41–44, 49, 50, 61; Invitations → Schema, API, Limits and hygiene, Frontend.

- Adds the `workspace_invitation` table: email stored lowercased and trimmed, Role, token stored only as a sha256 hash (32 random bytes, raw token never stored or logged), inviter, 7-day expiry, last-sent time (null = not delivered), send count, accepted/cancelled timestamps. One open Invitation per Workspace and email. RLS on, no policies; status (pending / expired / accepted / cancelled) is derived.
- A small mailer module with one `send` function; this ticket ships the SMTP adapter that sends to local Mailpit (the Brevo adapter is ticket 06). The send happens after the DB write; a failed send keeps the Invitation and reports `not_delivered`.
- Per-email results: `invited`, `already_member`, `already_invited` (re-sent if the open one has expired), `invalid_email`, `not_delivered`. Mixed-case and duplicate input is normalised.
- Workspace Admin only; anonymous callers (Demo Visitors) are refused. At most 20 emails per request and 50 sends per Workspace per day (429).
- Joining creates no Project Roles; the email says who invited the person to which Workspace.
- In a Demo Workspace the Invite button is disabled with the tooltip "Create an account to invite teammates".
- Reuses the Members page (Membership & Roles 02) and `requireWorkspaceRole` (Membership & Roles 01).

**Blocked by:** None (can start immediately)

**Status:** done (manual Mailpit eyeball check outstanding; covered by an automated SMTP test)

- [x] Migration creates `workspace_invitation` with the unique open-Invitation rule; no policies
- [x] API test: an Admin invites several emails and gets a per-email result for each (invited, already_member, already_invited, invalid_email)
- [x] API test: Editors, Viewers and anonymous callers are refused
- [x] API test: more than 20 emails in one request is refused; the daily Workspace send cap returns 429
- [x] API test: an expired open Invitation to the same email is re-sent (`already_invited`), not duplicated
- [x] API test: a failed send leaves the Invitation in place and reports `not_delivered`
- [x] The Invite members dialog has email chips, a Role select defaulting to Editor, and shows per-email results
- [x] The Invite button is disabled with the tooltip in a Demo Workspace
- [ ] Manual (Mailpit): the invitee receives an email naming the inviter and Workspace
