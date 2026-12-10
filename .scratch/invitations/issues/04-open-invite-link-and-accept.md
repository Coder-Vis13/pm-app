# 04: Open an invite link and accept it (existing account)

**What to build:** An invitee with an account opens their link, sees the Workspace, inviter and Role, signs in with their email locked, clicks **Accept**, and lands in the inviting Workspace as a Member with that Role and no Project Roles. Spec: User Stories 62, 63, 65–70; Invitations → Email binding, API, Frontend, Edge cases.

- Preview (`by-token`) needs no auth and is mounted before the global auth middleware. It returns Workspace name, inviter name, Role, masked email, status and whether an account exists (only the token holder learns this).
- Accept requires a signed-in, non-anonymous user whose **confirmed** email equals the Invitation's (case-insensitive). The Role comes from the Invitation, never the request. One conditional update (unaccepted, uncancelled, unexpired) then a Workspace-membership upsert; of concurrent accepts exactly one succeeds. Already a Member: success, no Role change.
- Errors: 404 unknown token, 410 expired / cancelled / used, 403 wrong account or anonymous.
- A public `/invite/:token` route (deep links skip the landing page; no-referrer policy). The token survives the sign-in redirect in session storage.
- Page states: invalid / expired / cancelled / used; sign in (email locked); Accept; signed in as a different account (says which email it is for, offers sign-out); a Demo Visitor session (told to leave the demo and use a real account, offers sign-out).
- After accepting, the user lands in the inviting Workspace (the switcher remembers it). Reopening the link as an existing Member goes to the Workspace.

**Blocked by:** 02

**Status:** ready-for-agent

- [ ] API test: preview works with only the token and exposes only a masked email
- [ ] API test: accept joins with the invited Role and creates no Project memberships; GET members then includes the invitee
- [ ] API test: a different confirmed email returns 403; an anonymous caller returns 403
- [ ] API test: a second accept by someone else returns 410; by the same Member succeeds without changing their Role
- [ ] API test: cancelled and expired links return 410; unknown token returns 404
- [ ] API test: two concurrent accepts, exactly one succeeds
- [ ] `/invite/:token` shows every state above and lands the user in the inviting Workspace
- [ ] Manual (browser + Mailpit): invite an existing account, follow the email link, sign in, accept, see the Workspace and no Project access to change
