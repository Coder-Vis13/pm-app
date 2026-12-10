# 05: Join from an invite link without an account (inline sign-up)

**What to build:** An invitee with no account signs up right on the invite page (name and password), with no second confirmation email, and is signed in and accepted straight into the Workspace. Spec: User Story 64; Invitations → Sign-up from an Invitation, API, Edge cases.

- `POST by-token/:token/signup {name, password}` needs no auth (mounted before the global auth middleware). Holding the link proves inbox ownership, so the backend creates the user already confirmed through the admin API for the Invitation's email. 409 if an account already exists; 410/404 for bad links.
- The normal sign-up page still requires email confirmation.
- The invite page shows the sign-up form when `accountExists` is false, then signs in and accepts in one flow. Handle the new user's own "My Workspace" still being created at sign-up, and land in the inviting Workspace.
- An existing but unconfirmed account is a known edge case: decide and cover its behaviour (do not create a duplicate, do not let an unconfirmed email accept).

**Blocked by:** 04

**Status:** ready-for-agent

- [x] API test: signup for a new email creates a confirmed user who can then accept and join
- [x] API test: signup for an existing account returns 409; for an expired, cancelled or used link returns 410
- [x] API test: the signup endpoint needs no auth but refuses an unknown token
- [x] The invite page shows inline sign-up for new emails, then signs in and accepts without a confirmation email
- [x] The unconfirmed-account edge case is handled and covered by a test
- [ ] Manual (browser): a brand-new email joins through the link and lands in the inviting Workspace
