# 02: Pending Invitations list: Copy link and Cancel

**What to build:** On the Members page a Workspace Admin sees every open Invitation (pending and expired) with who sent it and when, and can copy its link or cancel it. Copy link is the fallback when email fails. Spec: User Stories 45, 47, 48; Invitations → API, Frontend.

- List shows email, Role, inviter, last-sent time and a derived badge: Pending, Expired or Not delivered. Never returns tokens.
- Copy link rotates the token (the old link stops working) and returns the new link, which the page copies to the clipboard.
- Cancel makes the Invitation unusable and removes it from the open list; the same email can be invited again afterwards.
- All three are Workspace Admin only and refuse anonymous callers.
- The Copy-link endpoint is also how API tests obtain invite links (tests stay within the HTTP seam).

**Blocked by:** 01

**Status:** ready-for-agent

- [x] API test: the list shows pending, expired and not-delivered Invitations with inviter and never exposes a token
- [x] API test: Copy link returns a link; asking again returns a different one
- [x] API test: Cancel removes it from the list, and the same email can be invited again
- [x] API test: non-Admins and anonymous callers are refused on all three
- [x] The pending list on the Members page shows the badges, with Copy link and Cancel actions (Cancel confirms)
- [ ] Manual: Copy link puts a usable URL on the clipboard
