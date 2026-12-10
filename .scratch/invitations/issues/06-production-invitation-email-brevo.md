# 06: Production invitation email: Brevo adapter and API key

**What to build:** In production, Invitation emails reach real people outside the Supabase team: the mailer sends through Brevo's transactional HTTP API (Render's free tier blocks outbound SMTP). Spec: Invitations → Email delivery, Technology choices.

- A second mailer adapter for Brevo's HTTP API, chosen by an env var (SMTP to Mailpit stays the local adapter). A send refused by Brevo, including its 300-emails-per-day cap, is reported as `not_delivered` and the Invitation is kept.
- Sender is the app-only address already verified in Brevo (auth ticket 05); display name "Flowsight"; the owner's personal address never appears. Some emails may land in spam, and Copy link is the fallback.
- **Owner task** for the Brevo API key on the backend's Render env (never committed). Use the `wizard` skill to generate a step-by-step script; delete it once this closes.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Brevo adapter written and selected by env var; the key is read from env only and never logged
- [ ] A refused Brevo send results in `not_delivered` (unit-level check with a faked HTTP call)
- [ ] Brevo API key set in the production backend env
- [ ] Manual (production): an Invitation to an outside address arrives (inbox or spam) and its link opens the invite page
