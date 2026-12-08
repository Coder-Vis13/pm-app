# Spec: Authentication, Demo Workspaces and Invitations

Status: open
Labels: ready-for-agent
Source: `docs/features/auth-demo-invitations/design.md` (design doc)
Related: `docs/features/demo-mode/spec.md` specifies Demo Workspaces in implementation detail and records later owner decisions for that feature (Demo Mode ships first; Atlas-only seeding; a fifth persona).

> **Phases revised 2026-12-08 (owner decisions).** Problem, Solution, User Stories and Implementation Decisions follow the design doc's settled design (§1–§7), except email delivery: there is no sending domain, so Brevo's free plan replaces Resend (see Invitations → Email delivery). Demo Mode has shipped and delivered the Identity Foundation; the remaining work is Authentication → Membership & Roles → Invitations (see Implementation Phases). Design doc §8 and §11.3/§11.10 are superseded where they differ.

## Problem Statement

PM App is a junior developer's portfolio project. Recruiters and hiring managers must be able to try it in seconds, with no sign-up or email, and find a Workspace full of realistic Projects, Tasks, Dependencies and Insights, not a blank screen.

The current demo fails this:
- **Shared.** One in-memory copy on the server; every visitor sees (and can wreck) everyone's changes.
- **Ephemeral.** Reset only on server restart; lost on every redeploy.
- **Stale.** Fixed July–October 2026 dates, so Overdue Tasks, Project Health and Insights drift further out of date daily.
- **A second app.** ~2,000 lines re-implement the backend, so the demo doesn't prove the real system works.

Outside the demo:
- **No real sign-in.** The backend trusts a user-ID header, so anyone can act as anyone.
- **Open database.** Live policies let anyone with the public key read and write every table.
- **No membership management.** No way to invite people to a Workspace or manage Members and Roles from the app.
- **No Project ever gets an Admin.** The creator becomes an Editor; adding Members and deleting a Project require a Project Admin; Workspace Members get only implicit Viewer access. So nobody, not even the Workspace Owner, can manage a Project's Members or delete a Project through the app. Confirmed live: no Project has a Project Admin.
- **Workspace Roles are stored but never checked**, so they mean nothing.

## Solution

- **Landing page first.** Every visitor arrives at a minimalist public page with three visible options: **Try the demo**, **Sign up**, **Sign in**. The app opens only after choosing one.
- **One-click demo.** **"Try the demo — no sign-up"** lands the visitor, within a couple of seconds, in their own private **Demo Workspace**: a realistic Project with Sections, Tasks, Dependencies, Task History, fictional teammates and live Insights. It is the real app on the real database. Changes are private, survive reloads, can be reset with one click, and are deleted after 7 days.
- **Real accounts.** Email + password sign-up creates an account and a Workspace. Every request is authenticated; the server decides what each Member may do from their Role.
- **Email Invitations.** A Workspace Admin invites one or more addresses with a Workspace Role (Workspace settings → Members → **Invite members**). Each person gets a unique link that works only for their email; they sign in or sign up, accept, and join. Admins see pending Invitations and can resend, copy the link, or cancel.
- **Workspace ≠ Project.** Joining a Workspace grants no Project membership. New Members can view Projects but can't change work or be assigned until a Project Admin or Workspace Admin adds them to a Project with a Role.
- **Membership management.** Admins view Members, change Roles, remove people, and add Workspace Members to Projects with a Project Role. A Project's creator becomes its Admin, so every Project is manageable.
- **Demo limits.** Invitations are disabled in a Demo Workspace (they need real people). Member and Role management works on the fictional teammates.

## User Stories

### Recruiter / demo visitor
1. As a recruiter, I want a "Try the demo" button on the landing page, so that I can explore without creating an account.
2. As a recruiter, I want the demo to need no email or password, so that I don't hand my details to an app I'm evaluating.
3. As a recruiter, I want to land directly on a populated Project overview, so that I immediately see what the app does.
4. As a recruiter, I want realistic Projects, Sections, Tasks, Subtasks and Dependencies, so that it feels like a real team's work.
5. As a recruiter, I want Insights, Workflow Signals and Project Health already visible, so that I see the distinctive features without generating history myself.
6. As a recruiter, I want demo dates relative to today, so that Overdue Tasks, Start Dates and Due Dates look plausible whenever I visit.
7. As a recruiter, I want to create, edit, move and delete Tasks, so that I can judge the interactions.
8. As a recruiter, I want to change Status, Priority, Start Date and Due Date, so that I can see Health and Insights react.
9. As a recruiter, I want to add and remove Assignees, so that I can try collaboration features.
10. As a recruiter, I want to create and remove Dependencies and see Date Conflicts, so that I can try dependency tracking.
11. As a recruiter, I want to create and delete Sections and Projects, so that I can try structuring work.
12. As a recruiter, I want My Tasks to show Tasks assigned to me, so that the personal view isn't empty.
13. As a recruiter, I want my changes private, so that other visitors don't see or overwrite them.
14. As a recruiter, I want my changes to survive a reload, so that I don't lose my exploration.
15. As a recruiter, I want to return to the same Demo Workspace later in the same browser, so that I can continue where I left off.
16. As a recruiter, I want a "Reset demo" button, so that I can restore the original data.
17. As a recruiter, I want a banner saying I'm in a Demo Workspace, so that I know my data is temporary.
18. As a recruiter, I want fictional teammates, so that Assignees, Members and Roles are meaningful.
19. As a recruiter, I want to see the Workspace's Members and Roles, so that I can evaluate membership management.
20. As a recruiter, I want to add a fictional teammate to a Project with a Role, so that I can try Role management without real people.
21. As a recruiter, I want to change a fictional teammate's Workspace or Project Role, so that I can see permission management.
22. As a recruiter, I want to remove a fictional teammate from a Project, so that I can see what happens to their Task assignments.
23. As a recruiter, I want the Invite button to explain that invitations need an account, so that I know the feature exists and why it's disabled.
24. As a recruiter, I want a "Create account" link in the demo banner, so that I can sign up if interested.
25. As a recruiter, I want the demo to load quickly with a clear progress ("setting up") state, so that the first impression isn't a blank or broken page.
26. As a recruiter, I want a clear error and a retry if setup fails, so that I'm never stuck on a frozen page.

### New and returning user
27. As a new user, I want to sign up with name, email and password, so that I have my own account.
28. As a new user, I want a Workspace created at sign-up, so that I can start immediately.
29. As a new user, I want my name shown in the sidebar, Assignee pickers and Members list, so that teammates recognise me.
30. As a returning user, I want to sign in with email and password, so that I can access my Workspaces.
31. As a signed-in user, I want my session to persist across reloads, so that I don't sign in repeatedly.
32. As a signed-in user, I want to sign out, so that I can secure my account on a shared machine.
33. As a signed-out visitor, I want app pages to redirect me to the landing page, so that I never see broken, unauthorised pages.
34. As a user, I want clear errors for a wrong password or an already-registered email, so that I can fix the problem.
35. As a member of several Workspaces, I want to switch between them, so that I can work across teams.

### Workspace Admin / Workspace Owner
36. As a Workspace Admin, I want to see all Members with names, emails and Roles, so that I know who has access.
37. As a Workspace Admin, I want to change a Member's Workspace Role, so that I can grant or limit permissions.
38. As a Workspace Admin, I want to remove a Member, so that people who leave lose access.
39. As a Workspace Admin, I want removal to also remove their Project memberships and Task assignments, so that no stale access or Assignees remain.
40. As a Workspace Owner, I want protection from removal or demotion, so that my Workspace always has its Owner.
41. As a Workspace Admin, I want an "Invite members" action in Workspace settings, so that I can bring my team in from one place.
42. As a Workspace Admin, I want to enter several emails at once with a Workspace Role, so that I can invite a team quickly.
43. As a Workspace Admin, I want each invitee emailed a unique link, so that I don't send links myself.
44. As a Workspace Admin, I want a per-address result (invited, already a Member, already invited, invalid, not delivered), so that I know exactly what happened.
45. As a Workspace Admin, I want to see pending and expired Invitations with sender and date, so that I know who hasn't joined.
46. As a Workspace Admin, I want to resend an Invitation, so that someone who lost it or let it expire can still join.
47. As a Workspace Admin, I want to cancel an Invitation, so that a mistaken one can't be used.
48. As a Workspace Admin, I want to copy an Invitation's link, so that I can deliver it another way if email fails.
49. As a Workspace Admin, I want Invitations to expire after 7 days, work once, and only for the invited email, so that forwarded or old links can't let anyone else in.
50. As a Workspace Admin, I want invitees to join with no Project Roles, so that I control which Projects each person works in.
51. As a Workspace Admin, I want to manage the Members of any Project in my Workspace, so that no Project is left unmanageable.
52. As a Workspace Owner or Admin, I want my rights over a Project's Tasks to still follow my Project Role, so that the Glossary's Role rules stay consistent.
53. As a Workspace Editor, I want to create Projects and become their Project Admin, so that I can staff and run them.
54. As a Workspace Viewer, I want to view but not create Projects, so that read-only stakeholders stay read-only.

### Project Admin
55. As a Project Admin, I want to see a Project's Members and Roles, so that I know who can change work.
56. As a Project Admin, I want to add a Workspace Member with a Role, so that they can contribute.
57. As a Project Admin, I want to change a Project Member's Role, so that permissions follow responsibilities.
58. As a Project Admin, I want to remove a Project Member, so that they lose their Role; their Task assignments in the Project are removed too.
59. As a Project Admin, I want the Members picker to show only Workspace Members, so that I can't add outsiders.
60. As a Project creator, I want to become the Project's Admin, so that I can add teammates straight away.

### Invitee
61. As an invitee, I want an email saying who invited me to which Workspace, so that I recognise and trust it.
62. As an invitee, I want the link to show the Workspace, inviter and my Role before I accept, so that I know what I'm joining.
63. As an invitee with an account, I want to sign in (email prefilled) and then accept, in one flow.
64. As an invitee without an account, I want to sign up on the invitation page without a second confirmation email, so that joining is quick.
65. As an invitee, I want to click Accept explicitly, so that I don't join by accident.
66. As an invitee, I want to land in the inviting Workspace after accepting, so that I can start working.
67. As an invitee, I want a clear message if the link expired, was cancelled or was already used, so that I know to ask for a new one.
68. As an invitee signed in with a different account, I want to be told which email the Invitation is for and offered sign-out, so that I can switch accounts.
69. As an invitee who is already a Member, I want reopening the link to take me to the Workspace, so that clicking twice causes no errors.
70. As a demo visitor holding an invite link, I want to be told to leave the demo and use a real account, so that I don't join as a temporary user.
71. As a new Member, I want to understand that I can view Projects but must be added to one to work in it, so that an empty assignee list doesn't confuse me.
72. As a new Member, I want to keep my own "My Workspace" and switch between Workspaces, so that personal and team work stay separate.

### Developer and reviewers
73. As the developer, I want the demo to use the same routes and services as real users, so that I maintain one implementation and the demo proves the real system.
74. As the developer, I want the old in-memory demo code removed, so that the codebase is smaller.
75. As the developer, I want expired Demo Workspaces deleted automatically, so that the database doesn't grow unbounded.
76. As the developer, I want limits on demo creation and Demo Workspace size, so that anonymous visitors can't abuse the free-tier database. *(Very low priority, optional: may or may not be implemented in the future; not part of Demo Mode. See `docs/features/demo-mode/spec.md` Q8.)*
77. As the developer, I want direct database access via the public key denied, so that shipping the key to the browser exposes nothing.
78. As the developer, I want forged or missing tokens rejected, so that nobody can act as another user.
79. As the developer, I want demo dates generated relative to now, so that the demo never goes stale.
80. As the developer, I want Demo Workspace Insights produced by the real Insight pipeline, so that the demo shows genuine output.
81. As the developer, I want invitation tokens stored only as hashes and sending rate-limited, so that a leak or a malicious Admin can't abuse Invitations.
82. As the developer, I want all email (ours and Supabase's) captured locally in development, so that I can test without sending real email.
83. As a technical reviewer, I want a documented architecture (ADR, Glossary terms, README), so that I understand the decisions quickly.
84. As a technical reviewer, I want automated API tests for authentication, Demo Workspaces, membership and Invitations, so that I can trust the security-relevant behaviour.

### Landing page (every visitor)
85. As a first-time visitor, I want a one-line description of the app, so that I understand it before choosing.
86. As a first-time visitor, I want Try the demo, Sign up and Sign in visible together, so that I can pick a path without hunting.
87. As a recruiter, I want "Try the demo" most prominent, with a note that it's private sample data deleted after 7 days, so that I know it's safe and quick.
88. As a returning demo visitor, I want "Continue your demo", so that I get back to my sandbox instead of starting over.
89. As a signed-in user, I want the landing page to take me straight into the app, so that I don't click through it every time.
90. As anyone, I want sign-out to return me to the landing page, so that the next step is obvious.
91. As a recruiter, I want a link to the source code, so that I can review the engineering.
92. As a visitor on a slow free-tier host, I want the backend woken as soon as the landing page loads, so that the demo starts faster.

## Implementation Decisions

### Authentication
- **Supabase Auth, email + password**, is the only sign-in method for the MVP (plus anonymous sign-in for the demo).
- **Email confirmation on.** Email-bound Invitations need proven emails; with confirmation off, Supabase lets anyone sign up with an address they don't own. Anonymous sign-in sends no email, so the demo is unaffected. Confirmation emails go out through Brevo, set as Supabase Auth's custom SMTP (see Invitations → Email delivery); Supabase's built-in sender only reaches the project's team addresses.
- **Session:** the frontend owns it via the Supabase client (publishable/anon key); the API client sends the access token as `Authorization: Bearer`.
- **Verification:** backend middleware verifies the JWT locally with Supabase claims verification and asymmetric signing keys, setting the request's user ID (`sub`) and `isAnonymous` (`is_anonymous`). Missing/invalid token → 401. The `X-User-Id` path is removed entirely.
- The user-ID accessor keeps its interface (no service signature changes); a sibling accessor exposes `isAnonymous`.
- The signup trigger (creates `app_user`, a Workspace and an Admin membership) also sets the name from signup metadata, falling back to the email local part, then "Guest" for anonymous users.
- **The Express backend is the only authorization layer** and keeps the service-role key; the access/membership services enforce Roles.
- Email transport is covered under Invitations → Email delivery.

### Database access lockdown
- Drop every "allow all for demo" policy and the unused "project members can access …" policies. RLS stays enabled with **no** policies, so anon and authenticated clients get nothing via the REST API.
- **Release blocker:** ships in the same release as the frontend Supabase client. Verify: no public policies remain and an anon-key REST request returns nothing.
- No full RLS policies: a single authorization layer is deliberate (ADR-0002).

### Demo Workspaces
- **Definition:** a Workspace owned by a Supabase **anonymous** user. No schema flag: the anonymous owner *is* the marker.
- **Endpoints** (anonymous callers only):
  - `POST /api/demo/workspace`: seeds the caller's Workspace only if it has no Projects (idempotent) and renames it to the fixture's Workspace name; returns `{ workspaceId, projectId }`.
  - `POST /api/demo/workspace/reset`: purges the Workspace's data and seeds again.
- **Flow:** frontend signs in anonymously → calls setup → opens the returned Project's overview.
- **Demo seed service** (new deep module), roughly `seedDemoWorkspace(userId, workspaceId, now)` and `resetDemoWorkspace(userId, workspaceId, now)`. Reuses the existing fixtures unchanged:
  - Every fixture ID → fresh UUID; the fixture's demo user → the caller.
  - Every timestamp and date shifted forward by whole weeks: `floor((now − anchor) / 7 days)` weeks, where the anchor is the latest fixture *event* (creation or history), not the latest date. This preserves weekdays and Working-Hours durations, keeps events ≤ now, and leaves later Due Dates in the future. No snapping (decided 2026-12-04; details in `docs/features/demo-mode/spec.md` §5.4).
  - Insert order: Projects → Sections → Tasks → Assignees → Dependencies.
  - Trigger-generated Task History and assignee events for seeded Tasks are deleted and replaced by the fixture's curated, time-shifted history. Triggers are not disabled.
  - Fixture Insights are not inserted; the real Insight computation runs after seeding.
  - On any failure: purge the Workspace's data and return 500.
- **Fictional teammates:** global persona `app_user` rows (the fixtures' fixed user IDs), created once by migration with realistic names and `@example.invalid` emails. Each Demo Workspace adds them as Workspace Members with mixed Roles; at least one has no Project Role, so the visitor has someone to add to a Project.
- **`purge_workspace_data(workspace_id)`** deletes the Workspace's Projects and everything under them in FK-safe order (Dependencies, Insights, workflow events, Task History / assignee events / audit-log rows, Tasks, Sections, Projects); keeps the Workspace row.
- **`purge_expired_demo_users()`** removes anonymous users older than 7 days with their Workspace data, Workspace, memberships, `app_user` and `auth.users` rows. Runs daily via pg_cron (enabled by migration).
- **Abuse limits:** Supabase's per-IP anonymous sign-in limit (default). *Optional, very low priority, may or may not be implemented:* a per-IP rate limit on demo endpoints (~10/hour); per-Workspace caps for anonymous owners (~500 Tasks, a small number of Projects) in the Task and Project create paths. Not part of Demo Mode (`docs/features/demo-mode/spec.md` Q8).
- **Frontend:** the Try the demo entry points (see Landing page) and a banner — "Demo workspace · private · deleted after 7 days" — with **Reset demo** (asks for confirmation first) and **Create account** (MVP: signs out and opens sign-up).
- **Removed:** the in-memory demo service, demo-mode middleware and its request flag, all `isDemoMode` route branches, demo-only analytics/insights helpers, the demo config constant, and the frontend demo build flag. The fixture file stays as seed input.

### Membership and Roles
- **Project access rules:**
  1. **Workspace ≠ Project.** Joining a Workspace (by Invitation or otherwise) creates no Project memberships. A Workspace Member who isn't a Project Member can *view* every Project in the Workspace as implicit Viewer, but isn't listed as a Project Member, can't be an Assignee, and can't change work. Private Projects are deferred.
  2. A Project Role (Admin, Editor, Viewer) is gained only by explicit addition by a Project Admin or Workspace Admin. The person must already be a Workspace Member (enforced by a DB trigger).
  3. **The Project creator becomes its Project Admin** (Glossary change; previously Editor). A one-off migration backfills each Admin-less Project by making its creator Admin, if still a Workspace Member.
  4. **Workspace Admins (incl. Owner) manage every Project's Members and can delete any Project** in their Workspace, but gain no Task-editing rights: work rights follow their Project Role. Implemented as one access check, "can manage Project Members", used by the Project member endpoints and Project deletion. Since Workspace Admins can always step in, there is no "last Project Admin" guard.
  5. Removing someone from a Workspace removes all their Project memberships and Task assignments there; their Task History stays.
- **Workspace Roles become enforced** via a "require Workspace Role" check reusing the existing Role ranking; the Owner always counts as Admin.

  | Role | Capabilities |
  |---|---|
  | Owner | Everything Admin can, plus rename/delete the Workspace. Can't be removed or demoted. |
  | Admin | Invite / resend / cancel Invitations; change Workspace Roles; remove Members; manage any Project's Members; delete any Project; create Projects. |
  | Editor | Create Projects (becoming their Admin); view all Projects. |
  | Viewer | View all Projects; can't create Projects. |

- **Workspace member endpoints:** list Members (any Member); change a Member's Workspace Role (Workspace Admin; not the Owner); remove a Member (Workspace Admin, or self to leave; not the Owner).
- **Project member endpoints:** existing add/upsert and remove, now guarded by "can manage Project Members". Removing a Project Member still removes their Assignee rows in that Project.
- **Frontend:** Workspace settings → Members (table, Role select, Remove, Invite members, pending-Invitations list); a Project Members dialog (add from Workspace Members, Role select, Remove); the workspace switcher remembers the current Workspace.

### Invitations
- **Not Supabase `inviteUserByEmail`.** It invites people to create an account, not to join a Workspace, and:
  - fails for emails that already have an account (the core case: people join several Workspaces);
  - creates the auth user immediately, firing the signup trigger and creating an `app_user` and "My Workspace" for someone who may never accept;
  - carries Workspace and Role only in user-editable metadata;
  - can't be cancelled without deleting the user;
  - ties expiry to the project-wide link expiry (≤ 24 h).

  Supabase Auth is still used for sign-in, sign-up, confirmation and sessions, plus one admin call (create a confirmed user) for invite sign-ups.
- **Flow:**
  1. Workspace Admin: Workspace settings → Members → **Invite members**; enters emails and a Workspace Role (default Editor); sends.
  2. Each address gets a pending Invitation and an email with a unique, email-bound link.
  3. Invitee opens the link, signs in (or signs up), clicks **Accept**, and becomes a Workspace Member with that Role and no Project Roles (access rules above).
  4. Admins see pending and expired Invitations and can Resend, Copy link, or Cancel.
- **Schema** (trimmed from the design doc):

  ```
  workspace_invitation(
    id, workspace_id → workspace (cascade),
    email text (stored lowercased + trimmed), role role_type default 'editor',
    token_hash text unique,          -- sha256 of a 32-byte random token; raw token never stored
    invited_by → app_user,
    created_at, expires_at default now()+7d,
    last_sent_at null (null = not delivered), send_count,
    accepted_by → app_user null, accepted_at null, cancelled_at null
  )
  unique (workspace_id, email) where accepted_at is null and cancelled_at is null
  -- RLS enabled, no policies; status (pending/expired/accepted/cancelled) is derived
  ```
- **Email binding:** to accept, the caller must be signed in, not anonymous, with a **confirmed** email equal (case-insensitive) to the Invitation's, checked from the verified JWT plus the user's confirmation status. The Role comes from the Invitation, never the request. Accept = one conditional update (unaccepted, uncancelled, unexpired) then a Workspace-membership upsert; of concurrent accepts, exactly one succeeds.
- **Sign-up from an Invitation:** holding the link proves inbox ownership, so the invite page offers inline sign-up (name + password); the backend creates the user already confirmed (admin API), then the frontend signs in and accepts. No second confirmation email. The normal sign-up page still requires confirmation.
- **API:**

  | Endpoint | Behaviour | Access |
  |---|---|---|
  | `POST /api/workspaces/:id/invitations` `{ emails[], role }` | Per-email result: `invited` \| `already_member` \| `already_invited` (re-sent if expired) \| `invalid_email` \| `not_delivered` | Workspace Admin, not anonymous |
  | `GET /api/workspaces/:id/invitations` | Open Invitations (pending + expired) with derived status, inviter, last-sent time; never tokens | Workspace Admin |
  | `POST /api/invitations/:id/resend` | Rotate token, reset expiry to 7 days, re-email | Workspace Admin |
  | `POST /api/invitations/:id/link` | Rotate token, return `{ url }` for Copy link (the fallback before email delivery works) | Workspace Admin |
  | `DELETE /api/invitations/:id` | Cancel | Workspace Admin |
  | `GET /api/invitations/by-token/:token` | `{ workspaceName, inviterName, role, maskedEmail, status, accountExists }` | **No auth** (token holder) |
  | `POST /api/invitations/by-token/:token/signup` `{ name, password }` | Create a confirmed user for the Invitation's email; 409 if the account exists | **No auth** |
  | `POST /api/invitations/by-token/:token/accept` | `{ workspaceId }`; already a Member → success, no Role change | Auth, not anonymous, matching confirmed email |

  The two no-auth endpoints are mounted before the global auth middleware.
  Errors: 404 unknown token · 410 expired / cancelled / used · 403 wrong account / anonymous / non-Admin · 409 already a Member or account exists · 429 send limits.
- **Limits and hygiene:** ≤ 20 emails per request; ≤ 50 sends per Workspace per day; Resend ≤ 1/min per Invitation; tokens never logged; the invite page sends `Referrer-Policy: no-referrer`. Brevo's free plan caps the whole app at 300 emails per day (confirmations and Invitations together); a send refused by Brevo is treated as `not_delivered`.
- **Technology choices** (design doc §11.10):

  | Need | Choice | Not chosen, and why |
  |---|---|---|
  | Authentication | Supabase Auth (email + password, confirmation on, anonymous for demo) | Own auth / Auth0 / Clerk: more code and another vendor; Supabase is already wired into the DB. |
  | Invitation management | Express backend + `workspace_invitation` table | Supabase `inviteUserByEmail`: see above. |
  | Secure tokens | Node `crypto` (32 random bytes, sha256 stored) | Signed JWT links still need a table to cancel/rotate; UUIDs aren't designed to be secrets. |
  | Email provider | Brevo free plan (300 emails/day), no domain: a sender address made just for the app is verified with Brevo. Also configured as Supabase Auth's custom SMTP. (Decided 2026-12-08.) | Resend (original choice): sends to other people only from a verified domain, and no domain will be bought. Gmail (SMTP for Supabase + Gmail API for the backend): better inbox placement, but needs a Google Cloud project and an OAuth app published to production, or its refresh token expires after 7 days. Supabase built-in sender: team addresses only. No email at all (Copy link only, confirmation off): loses email-bound security and real Invitations. |
  | Backend email transport | Brevo's transactional HTTP API in production; SMTP to local Mailpit in development. One small mailer module, adapter chosen by env var. | SMTP from the backend in production: Render's free web services block outbound ports 25, 465 and 587 (since Sept 2025). Supabase Send-Email hook: covers only Auth emails. |
  | Local email testing | Mailpit from the Supabase CLI stack (expose SMTP port 54325) | MailHog/Ethereal: an extra tool; Mailpit already runs and catches Supabase's emails too. |
  | Abuse limits | `express-rate-limit` + per-Workspace daily send cap | CAPTCHA: deferred until abuse appears. |

- **Email delivery** (revised 2026-12-08: no domain, Brevo instead of Resend):
  - **Invitation emails:** a small mailer module with one `send` function and two adapters, picked by env var: Brevo's transactional HTTP API in production (the backend runs on Render's free tier, which blocks outbound SMTP ports), SMTP to Mailpit locally. Send happens after the DB write; on failure (including Brevo's daily cap) the Invitation is kept and marked not delivered.
  - **Confirmation emails:** Supabase Auth uses Brevo's SMTP relay as its custom SMTP in production (Supabase's servers send these, so Render's block doesn't apply), and Mailpit locally.
  - **Sender:** a new address made just for the app, verified as a Brevo sender; the owner's personal address never appears in email config. Brevo replaces a free-mailbox sender with its own address (like `name@<number>.t-sender-sib.com`); the display name stays "Flowsight". Some emails may land in spam; **Copy link** is the fallback.
- **Edge cases** (full table in design doc §11.7): existing vs new account · wrong account signed in · anonymous demo session opening a link · invitee already a Member · duplicate or expired open Invitation · mixed-case or duplicate input · expired / cancelled / used links · double-click and concurrent accept · token rotation on resend · delivery failure · inviter removed before accept (Invitation stays valid) · existing but unconfirmed account · new Member with no Project Roles · Workspace deleted · spam · enumeration (only the token holder learns `accountExists`) · the invitee's own "My Workspace" still being created at sign-up.
- **Frontend:**
  - Invite members dialog: multi-email chips, Role select, per-email results.
  - Pending list: badges Pending / Expired / Not delivered; Resend / Copy link / Cancel.
  - `/invite/:token` states: invalid · sign in (email locked) · inline sign-up · Accept · wrong account or demo session → sign out. The token survives the sign-in redirect in session storage; after accepting, the user lands in the inviting Workspace.
  - In a Demo Workspace the Invite button is disabled with the tooltip "Create an account to invite teammates"; the backend also refuses anonymous callers.

### Landing page and routing
- **Today** there is no URL routing: one component switches pages via in-memory state, and every visitor lands in the app. The router library is installed but unused.
- **Top-level routes only:**

  | Route | Access |
  |---|---|
  | `/` | Public landing page |
  | `/login`, `/signup` | Public |
  | `/invite/:token` | Public; deep links skip the landing page |
  | `/app/*` | Session required (real or anonymous); renders the existing app shell |
  | anything else | Redirect to `/` |

  The app shell keeps its state-based navigation; its only change is accepting an optional initial Project selection via router state (used after demo setup).
- **Design:** minimalist, one screen, existing UI components, no marketing sections. App name, one-line description, three feature lines (Projects & Dependencies, Project Health, Insights), a source-repo link, and three actions together: **Try the demo — no sign-up** (primary; helper text "A private sandbox with sample data. Deleted after 7 days."), **Sign up**, **Sign in**.
- **By session:** none → all three actions · real → redirect to `/app` · anonymous → **Continue your demo** replaces Try the demo, and choosing Sign up or Sign in first signs out of the demo.
- **Frontend functions:**
  - `startDemo()`: anonymous sign-in → demo setup endpoint → `/app` at the seeded Project. Shows "Setting up your demo workspace…", ignores double clicks, offers retry on error. Also linked as a secondary option from the sign-in/sign-up pages.
  - A session hook exposing the session and the anonymous flag.
  - Guards: "requires session" for `/app/*` (else `/`); "redirect if signed in" for `/`, `/login`, `/signup` (real session → `/app`).
  - Sign-out returns to `/`.
  - On mount, the landing page fires a background request to the health endpoint to wake a sleeping free-tier host.
- **Backend:** nothing new beyond the demo setup endpoint.
- **Deployment:** the static host needs an SPA fallback rewrite so client routes load on refresh.

### Data, migrations and configuration
- **First**, capture the live schema as a baseline migration; local migrations lag the live DB.
- **New migrations:** signup-trigger name · policy lockdown · persona users · purge functions + pg_cron job · Project-Admin backfill · invitation table.
- **Supabase project configuration** (prerequisites before the Authentication phase ships):
  - asymmetric JWT signing keys (otherwise claims verification costs a network call per request; done with Demo Mode);
  - a Brevo account on the free plan with a verified sender address made just for the app, set as Supabase Auth's custom SMTP (Brevo SMTP relay), and a Brevo API key in the backend's env for Invitation emails. No domain is needed. Without it, confirmation and Invitation emails can't reach anyone outside the Supabase team; Mailpit covers development;
  - email confirmation on.

### Documentation
- **Glossary, updated 2026-12-02:** Project creator becomes Project Admin; Workspace Admins (and Owner) manage every Project's Members and can delete Projects, but work rights follow the Project Role; Workspace Role capabilities; joining a Workspace grants no Project Role.
- **Glossary, add when shipped:** **Invitation**, **Demo Workspace**.
- **ADR-0002:** "Demo via anonymous-auth Demo Workspaces; backend as the sole authorization layer".
- **ADR-0003:** "Workspace Invitations in our own table, not Supabase `inviteUserByEmail`". Also records the email choice: Brevo's free plan with no domain, sent over its HTTP API because Render's free tier blocks SMTP, and the alternatives rejected (see Technology choices).
- Refresh the schema doc and README ("Try the demo" link, short GIF, architecture note).

## Implementation Phases

### Remaining work (decided 2026-12-08)

Demo Mode has shipped (`.scratch/demo-mode/track-issues.md`; ticket 18 is on hold until the phases below are done). It delivered the original phases 1, 2, 4, 5 and 6, the Identity Foundation parts of phase 3 (Supabase client, session provider, `/app` guard, Bearer interceptor, sign-out on 401, signup-trigger name chain, DB lockdown, SPA fallback), and part of phase 7. Each phase below ends in a working, mergeable state; tickets go under `.scratch/<feature>/`.

**Before starting:** the Demo Mode branch stack is pushed and merged into `main` (after checking which branch Render deploys from).

1. **Authentication.** `/login` and `/signup` pages (sign-up passes the name; "check your email" after sign-up; clear errors for wrong password / registered email), `RedirectIfSignedIn`, **Sign up** and **Sign in** added to the current landing page (an anonymous session signs out first), a sign-out action in the app, **Create account** in the demo banner, "or try the demo" link on the auth pages. Config: Brevo as Supabase Auth's custom SMTP, email confirmation on; Mailpit locally. Tests: email/password user helpers; registered users' tokens accepted and not treated as anonymous; `/api/demo/*` refuses them.
2. **Membership & Roles.** Workspace Role enforcement (`requireWorkspaceRole`; e.g. Workspace Viewer can't create Projects); workspace member endpoints (change Role, remove, leave; Owner protected; removal cascades); Workspace settings → Members page; Project Members dialog wired to the rules above; workspace switcher that remembers the current Workspace (the sidebar currently always uses the first one). Works on Personas in Demo Workspaces. Tests: see Testing Decisions → Membership.
3. **Invitations.** `workspace_invitation` table, mailer (Brevo HTTP API / Mailpit adapters), service, endpoints (invite, list, resend, link, cancel, preview, signup, accept), Invite members dialog, pending list, `/invite/:token` page; anonymous callers blocked. Config: Brevo API key in the backend env. Tests: see Testing Decisions → Invitations.
4. **Docs.** Glossary (**Invitation**), ADR-0003 (incl. the email choice), schema doc, README.

**Finished** means these four phases have shipped. OAuth and upgrading a Demo Workspace to a permanent account stay out of scope; password reset is the first follow-up.

### Original phases (historical)

The original provisional plan, kept for reference; superseded by the list above.

1. **Baseline & test harness.** Baseline migration from the live schema. API test harness: test runner + HTTP client against `createApp()` and a local Supabase stack, with helpers to create users and get tokens.
2. **Backend authentication.** Bearer-JWT middleware with `isAnonymous`; `X-User-Id` removed; demo branches temporarily hard-wired off so the code compiles. Tests: missing/forged/valid tokens.
3. **Frontend authentication + landing page + DB lockdown (one release).** Top-level routing; landing page (Sign up / Sign in working; Try the demo wired in phase 6); Supabase client; session provider; sign-in/sign-up pages ("check your email" after sign-up); route guard; Bearer interceptor; sign-out; signup trigger reading the name; dropping the permissive policies; custom SMTP; email confirmation on.
4. **Demo Workspaces backend.** Persona migration, purge function, demo seed service, demo endpoints. Tests: seed idempotent and isolated per visitor, history/created timestamps ≤ now, Insights present, reset restores data, non-anonymous callers refused.
5. **Remove the old demo.** In-memory demo service, middleware, every route branch, demo-only helpers, frontend flag.
6. **Demo UX & lifecycle.** `startDemo` on Try the demo and the Continue your demo state; setup and error states; demo banner with Reset; pg_cron expiry job.
7. **Membership & Roles.** *Done 2026-12-02 (real + in-memory demo paths):* creator becomes Project Admin; Project Admin or Workspace Admin can manage Project Members and delete Projects; backfill migration written (applied 2026-12-04 per `docs/features/demo-mode/spec.md` §5.7). *Remaining:* Workspace Role enforcement, workspace member endpoints, Members page, Project Members dialog. Tests: Workspace Role capabilities, Project access rules, Owner protection, removal cascades.
8. **Invitations.** Table, mailer, service, endpoints (invite, list, resend, link, cancel, preview, signup, accept), Invite members dialog, pending list, `/invite/:token` page; anonymous callers blocked. Tests: see Testing Decisions.
9. **Docs.** Glossary, ADR-0002, ADR-0003, schema doc, README.

## Testing Decisions

- **One seam: the HTTP API.** Tests drive `createApp()` over HTTP against a local Supabase stack seeded per run, using real users and tokens (email/password users via the admin API; anonymous sign-ins). No service, repository or DB-function seams: the purge functions and seed service are exercised through the demo/reset endpoints and a test-only call to the expiry function.
- **Email:** the mailer points at local Mailpit; tests get invitation links from the Copy-link endpoint (staying within the HTTP seam). Delivery is checked by hand in Mailpit.
- **A good test** asserts only externally observable behaviour: status codes, response bodies, and what a later API call returns (e.g. "after accept, GET members includes the invitee"). Never internal calls, unexposed row shapes, or private helper output. Each test creates its own users and Workspaces, so tests are independent and order-free.
- **Covered:**
  - **Authentication:** no / forged / expired / valid token; an `X-User-Id`-only request.
  - **Demo Workspaces:** setup idempotent; two visitors isolated; dates relative to now; Insights and Health populated; visitor CRUD persists; reset restores fixture state; non-anonymous callers → 403; expiry function removes old anonymous users and leaves no data reachable.
  - **Membership:** each Workspace Role's capabilities (e.g. Workspace Viewer can't create Projects); creator is Project Admin; a Workspace Admin manages Project Members, but as Project Viewer can't edit Tasks; a Workspace Member with no Project Role can view but not edit or be assigned; Owner protection; removal cascades to Project memberships and Assignees; Project membership requires Workspace membership.
  - **Invitations:** Admin-only creation (Editors, Viewers, anonymous refused); per-email results (invited / already Member / already invited / invalid); preview needs only the token; sign-up-from-invite creates a confirmed user and refuses existing accounts; accept joins with the invited Role and **no Project memberships**; different confirmed email → 403; anonymous → 403; second accept by someone else → 410, by the same Member → success; cancelled → 410; expired → 410; resend/link rotation invalidates the old token; two concurrent accepts → exactly one succeeds; send limits → 429.
  - **Lockdown:** an anon-key-only Supabase REST request returns no rows.
- **Not automated (manual, in a browser with Mailpit locally):** landing states and redirects, Try the demo, sign-up and confirmation emails, invite page states and redirects, demo banner.
- **Prior art: none.** Existing backend test files are commented-out console scripts with no runner; this spec introduces the first real harness. Porting their Working Hours and history-metric scenarios to the runner as unit tests is out of scope.

## Out of Scope

- Password reset and change-password (the first follow-up; cheap once SMTP exists).
- OAuth providers (GitHub, Google).
- Upgrading an anonymous Demo Workspace to a permanent account with its data.
- Full RLS policies, or the frontend reading the database directly.
- CAPTCHA on anonymous sign-in.
- Shareable multi-use invite links; inviting straight into a Project with a Project Role; configurable expiry; a "pending Invitations for my email" inbox; bulk/CSV invites.
- Private Projects (hidden even from Workspace Members).
- Transferring Workspace ownership; renaming or deleting Workspaces beyond what exists today.
- An audit log of membership, Role and Invitation changes.
- Transactional (single-RPC) seeding.
- Automated frontend or end-to-end browser tests.
- A marketing site: pricing, testimonials, animations, SEO, separate landing-page deployment.
