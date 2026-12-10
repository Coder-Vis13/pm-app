# Invitations: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/auth-demo-invitations/combined-spec.md` (Implementation Phases → Remaining work → 3. Invitations; Invitations section) · Tickets: `issues/NN-*.md`

Scope: the Invitations phase only. Builds on the Members page and `requireWorkspaceRole` from Membership & Roles, and on Auth's Mailpit, email confirmation and Bearer middleware.

## Next up

**06 owner tasks**. All migrations are on the hosted project. Set `FRONTEND_URL` on Render. Then set the Brevo key via `scripts/wizard-brevo-key.sh`, do the outside-address check and delete the script.

Open decision: a copied invite link lets its holder create a confirmed account for the invited address.

## Sequence

Work top to bottom. The order follows every ticket's **Blocked by** line.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Invite members by email (Admin sends, per-email results)](issues/01-invite-members-by-email.md) | none | Done |
| 02 | [Pending Invitations list: Copy link and Cancel](issues/02-pending-invitations-list-copy-cancel.md) | 01 | Done |
| 03 | [Resend an Invitation](issues/03-resend-invitation.md) | 02 | Done |
| 04 | [Open an invite link and accept it (existing account)](issues/04-open-invite-link-and-accept.md) | 02 | Done |
| 05 | [Join from an invite link without an account (inline sign-up)](issues/05-join-from-invite-without-account.md) | 04 | Done |
| 06 | [Production invitation email: Brevo adapter and API key](issues/06-production-invitation-email-brevo.md) | 01 | Code done, owner tasks open |
| 07 | [Docs: Invitation glossary, ADR-0003, schema doc, README](issues/07-docs-invitations.md) | 05, 06 | Done |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.
3. Set it to **In Progress** here before writing any code. When every acceptance criterion in its ticket file is checked, set it to **Done**.
4. Update **Next up** whenever a status changes.

## Progress

- 2026-12-09: Tickets created from the combined spec's Invitations phase.
- 2026-12-09: Ticket 01 done on feature/invitations (df7af8a). Manual Mailpit UI check still to eyeball; full backend suite not run clean (demo.test.ts health test, purge tests slow on ~9k stale demo users).
- 2026-12-09: Ticket 02 done: list, Copy link and Cancel endpoints plus Pending Invitations list on the Members page. Invitations API tests pass (13/13). Manual clipboard check still to eyeball.
- 2026-12-09: Ticket 03 done: Resend endpoint (atomic 1/min cooldown, 429), Resend button per row; review fixes applied (4fecd03). Invitations tests 23/23. Manual Mailpit check of resent email still to eyeball.
- 2026-12-09: Ticket 04 done (69b76a1): public preview + accept endpoints, /invite/:token page. Invitations API 30/30, frontend 175/175. Manual browser + Mailpit check still to eyeball. Notes: used link returns 410 even for the accepter (frontend routes returning Members to the Workspace); preview adds workspaceId; email shown masked, not a locked field (inline sign-up is ticket 05).
- 2026-12-09: Ticket 05 done (31f4299): public signup endpoint creates a confirmed user; invite page shows inline sign-up. Invitations API 35/35, frontend 179/179. Unconfirmed account: signup returns 409, page shows sign in (no takeover). Manual browser check still to eyeball; weak-password 400 untested (local Supabase accepts any password).
- 2026-12-09: Ticket 06 code done (360dc65): Brevo HTTP mailer (MAIL_PROVIDER=brevo, BREVO_API_KEY, BREVO_SENDER_EMAIL), refused send => not_delivered; tests 40/40. Open owner tasks: set key in Render, production manual check; then delete scripts/wizard-brevo-key.sh and mark Done. Full backend suite not run.
- 2026-12-10: Ticket 07 done (docs). Branch review fixes applied: send cap counts every email, rate limits on preview/signup, repeat accept succeeds, failed Resend keeps its Sent time. Invitations, Brevo, lockdown and members tests 100/100, frontend 180/180; rest of backend suite and browser checks not run. Sign-in email is not prefilled/locked (preview only returns a masked address).
