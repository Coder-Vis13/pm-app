# 05: Production email: Brevo SMTP and confirmation on

**What to build:** On the production Supabase project, sign-up confirmation emails reach real people: Brevo's free plan is Supabase Auth's custom SMTP, email confirmation is on, and confirmation links land on the production frontend. Spec: Implementation Decisions → Authentication, Invitations → Email delivery, Data, migrations and configuration → Supabase project configuration.

This is an **owner task** (accounts, dashboards and secrets only the owner can handle). Use the `wizard` skill to generate a step-by-step script for it.

- A Brevo free account (300 emails/day) with a **new sender address made just for the app**, verified as a Brevo sender. The owner's personal address never appears in email config. Display name "Flowsight". No domain.
- Supabase Auth → custom SMTP = Brevo's SMTP relay (Supabase's servers send these, so Render's SMTP block doesn't apply). The Brevo API key for the backend's Invitation emails is **not** needed yet (Invitations phase).
- Supabase Auth: email confirmation on; Site URL and redirect allow-list = the production frontend URL.
- Ships with or after tickets 01–04 reaching production; turning confirmation on in production before the sign-up page exists changes nothing visible, but do it before announcing sign-up.
- Some emails may land in spam; note that in the release notes rather than fix it.

**Blocked by:** 01

**Status:** done

- [x] Brevo sender verified; SMTP credentials stored only in the Supabase dashboard (never committed)
- [x] Production Supabase: custom SMTP set to Brevo, confirmation on, Site URL / redirect URLs set to the production frontend
- [x] Manual (production): sign up with a real address outside the Supabase team → confirmation email arrives (inbox or spam) → link confirms and lands on the production frontend → sign in works
- [x] Demo still works in production (anonymous sign-in sends no email)

## Comments

- 2026-12-08: Wizard for this ticket: `scripts/auth-production-email-wizard.sh`. Run it from the repo root with `./scripts/auth-production-email-wizard.sh`. It is one-off: delete it once ticket 05 closes.
- 2026-12-09: Done. Auth work is deployed to production; owner confirmed the setup and all production checks (confirmation email arrived in the inbox, link landed on the frontend, sign out and sign in worked, demo sent no email). One-off wizard deleted. Still open: the spam-folder line for the release notes (place not decided).
