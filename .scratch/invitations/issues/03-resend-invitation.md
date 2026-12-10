# 03: Resend an Invitation

**What to build:** A Workspace Admin can resend an Invitation, so an invitee who lost the email or let it expire can still join. Spec: User Story 46; Invitations → API, Limits and hygiene.

- Resend rotates the token, resets expiry to 7 days from now, and re-emails.
- At most one resend per minute per Invitation (429).
- A not-delivered Invitation that resends successfully stops showing the Not delivered badge.
- Workspace Admin only; refuses anonymous callers.

**Blocked by:** 02

**Status:** ready-for-agent

- [x] API test: after Resend (and after Copy link) the previous link no longer works and the new one does (preview or accept, once ticket 04 lands; until then, the list shows a new last-sent time)
- [x] API test: an expired Invitation is pending again after Resend
- [x] API test: a second Resend within a minute returns 429
- [x] API test: non-Admins and anonymous callers are refused
- [x] The pending list has a Resend button
- [ ] Manual (Mailpit): the resent email arrives with a new link
