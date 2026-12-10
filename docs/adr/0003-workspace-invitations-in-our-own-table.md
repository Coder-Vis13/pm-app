# Workspace Invitations in our own table, not Supabase `inviteUserByEmail`

An **Invitation** is a row in `workspace_invitation`, created, emailed and accepted by the Express backend. Supabase Auth still does sign-in, sign-up, confirmation and sessions, plus one admin call: creating an already-confirmed user when someone signs up from their invite link, because holding the link proves they own the inbox.

We chose this because `inviteUserByEmail` invites someone to create an account, not to join a Workspace. It fails for an email that already has an account (the core case, since people join several Workspaces); it creates the auth user at once, so the signup trigger makes an `app_user` and a "My Workspace" for someone who may never accept; it carries the Workspace and Role only in user-editable metadata; it can't be cancelled without deleting the user; and its expiry is the project-wide link expiry, at most 24 hours.

The link carries 32 random bytes. The token is looked up by its sha256 hash, and an AES-256-GCM encrypted copy is stored beside it so that **Copy link** returns the same link that was emailed. The key is `INVITATION_TOKEN_KEY`, or is derived from the service-role key when that is unset. Accepting needs a signed-in, non-anonymous account whose confirmed email is the Invitation's, so a forwarded link lets nobody else in.

## Email delivery

There is no sending domain and none will be bought, so email goes through **Brevo's free plan** with a sender address made just for the app. The backend sends Invitations over **Brevo's HTTP API** because Render's free web services block outbound SMTP ports. Locally it sends SMTP to the Mailpit in the Supabase CLI stack. One small mailer module has both adapters, chosen by `MAIL_PROVIDER`. Supabase Auth's confirmation emails use Brevo's SMTP relay as custom SMTP; Supabase sends those, so Render's block doesn't apply.

## Considered Options

- **Supabase `inviteUserByEmail`.** Rejected for the reasons above.
- **Signed JWT links.** Cancelling and replacing a link would still need a table.
- **Storing only the token's hash.** We had this. Copy link then had to issue a new token, which stopped the emailed link working.
- **Resend** (the first choice of email provider). It sends to other people only from a verified domain.
- **Gmail** (SMTP for Supabase, the Gmail API for the backend). Better inbox placement, but it needs a Google Cloud project and an OAuth app published to production, or the refresh token expires after 7 days.
- **Supabase's built-in sender.** Reaches only the Supabase project's team addresses.
- **No email, only Copy link, with confirmation off.** Loses email-bound security and real Invitations.
- **SMTP from the backend in production.** Blocked by Render.
- **Supabase's Send Email hook.** Covers only Auth emails.
- **MailHog or Ethereal for local email.** Another tool to run; Mailpit already runs and catches Supabase's emails too.

## Consequences

- We own the whole lifecycle: expiry, cancelling, resending, single use and send limits (20 addresses per request, a daily cap of 50 per Workspace, one resend a minute per Invitation). The daily cap counts every email attempted in the last 24 hours, resends and refused sends included, and slots are reserved in the database before sending so parallel requests can't pass it together.
- The two routes that need no sign-in are rate limited per client IP with `express-rate-limit` (per 15 minutes: 60 previews, 10 sign-ups). Counts are held in memory, so they reset on restart and assume one server instance. Behind Render's proxy the app trusts one `X-Forwarded-For` hop (`TRUST_PROXY_HOPS` overrides).
- Accepting claims the Invitation and adds the membership in one database transaction, so a double-click succeeds both times.
- Brevo's free plan caps the whole app at 300 emails a day, confirmations included. A refused send keeps the Invitation, shown as not delivered.
- Brevo replaces a free-mailbox sender address with its own, so some email may land in spam. **Copy link** is the fallback.
- If the encryption key changes, existing links still work, but the next Copy link of an Invitation replaces its token.
