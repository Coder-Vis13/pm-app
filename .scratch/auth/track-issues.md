# Authentication: Implementation Tracker

**Read this file before starting any implementation work.** It decides what to work on next. Only then read that ticket's file in `issues/`.

Spec: `docs/features/auth-demo-invitations/combined-spec.md` (Implementation Phases → Remaining work → 1. Authentication) · Tickets: `issues/NN-*.md`

Scope: the Authentication phase only. Membership & Roles and Invitations come next, in their own folders.

**Prerequisite (from the spec):** the Demo Mode branch stack is pushed and merged into `main` (after checking which branch Render deploys from) before ticket 01 starts.

## Next up

Nothing: every Authentication ticket is Done. Membership & Roles comes next, in its own folder.

## Sequence

Work top to bottom. The order follows every ticket's **Blocked by** line.

| # | Ticket | Blocked by | Status |
|---|---|---|---|
| 01 | [Sign up with email and password, confirmed by email (locally)](issues/01-sign-up-with-email-confirmation.md) | none | Done |
| 02 | [Sign in with email and password](issues/02-sign-in-with-email-and-password.md) | 01 | Done |
| 03 | [Account menu with Sign out (real users only)](issues/03-account-menu-and-sign-out.md) | 02 | Done |
| 04 | [Landing page and demo connect to the auth pages](issues/04-landing-and-demo-link-to-auth.md) | 01, 02 | Done |
| 05 | [Production email: Brevo SMTP and confirmation on](issues/05-production-email-brevo-smtp.md) | 01 | Done |

## Picking the next ticket

1. If a ticket is **In Progress**, finish it first.
2. Otherwise take the first **Not Started** ticket in the table whose blockers are all **Done**.

## Progress

- 2026-12-08: Tickets created from the combined spec's Authentication phase. Owner decisions: Sign out is for real users only, demo visitors don't get it; 05 stays a separate owner ticket.
- 2026-12-08: Demo stack fast-forwarded into `main` and pushed. Integration branch `feature/auth` created; ticket 01 In Progress.
- 2026-12-08: Ticket 01 done on `feature/auth` (sign-up page, local confirmation via Mailpit, review fixes). Known pre-existing failure on `main`: demo.test.ts "seeded Project's Health is no worse than before ticket 24" (6 overdue Tasks), not yet ticketed.
- 2026-12-08: Ticket 02 In Progress on `feature/auth`.
- 2026-12-08: Ticket 02 code and review fixes merged into `feature/auth`; still In Progress until the manual browser checks pass.
- 2026-12-08: Ticket 02 done; owner confirmed all manual checks. Ticket 03 not started, at the owner's request.
- 2026-12-08: Ticket 03 In Progress on `feature/auth`.
- 2026-12-08: Ticket 03 code and review cleanups merged into `feature/auth`; still In Progress until the manual browser checks pass.
- 2026-12-08: Ticket 03 done; owner confirmed all manual checks.
- 2026-12-08: Ticket 04 In Progress on `feature/auth`.
- 2026-12-08: Ticket 04 code and review fixes merged into `feature/auth`; still In Progress until the manual browser checks pass.
- 2026-12-08: Ticket 04 done; owner confirmed all manual checks.
- 2026-12-08: Ticket 05 In Progress on `feature/auth`.
- 2026-12-08: Ticket 05 wizard written (`scripts/auth-production-email-wizard.sh`); still In Progress until the owner runs it and the production checks pass.
- 2026-12-08: Ticket 05 wizard review fixes made; still In Progress, wizard not yet run.
- 2026-12-09: Ticket 05 done; `feature/auth` is merged into `main` and live, owner confirmed all production checks. Authentication phase complete. Still open: spam-folder release note.
