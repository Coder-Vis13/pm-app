# 07: Docs: Invitation glossary, ADR-0003, schema doc, README

**What to build:** The shipped Invitations feature is documented. Spec: Implementation Phases → 4. Docs; Documentation items for Invitations.

- Glossary: add **Invitation** (and any status terms used), using the existing format and the "Avoid" lists.
- ADR-0003: "Workspace Invitations in our own table, not Supabase `inviteUserByEmail`", including the email choice (Brevo free plan, no domain, HTTP API because Render blocks SMTP) and the rejected alternatives.
- Schema doc: the `workspace_invitation` table, its unique open-Invitation rule, and that it has RLS and no policies.
- README: how to try Invitations locally with Mailpit, and the Brevo API key env var.

**Blocked by:** 05, 06

**Status:** resolved

- [x] Glossary has **Invitation**
- [x] ADR-0003 written
- [x] Schema doc covers `workspace_invitation`
- [x] README explains local Mailpit use and the production Brevo env var
