# Backend

## Tests

HTTP-level tests in `test/` run `createApp()` against a local Supabase stack
built only from `supabase/migrations/` (spec `docs/features/demo-mode/spec.md` §10).

```sh
# from the repo root (Docker must be running)
supabase start        # first time, or `supabase db reset` for a clean database

# from backend/
npm test
```

No `.env` is needed. `test/support/localStack.ts` runs once in the test runner
(via `test/support/globalSetup.mjs`) and again in every test file. The runner
calls `supabase status -o env` once and sets `SUPABASE_URL`,
`SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY` and `SUPABASE_DB_URL` plus the
marker `PM_TEST_STACK=1`; test files inherit them and skip the CLI, which fails
when called concurrently. Every process refuses to run unless both
`SUPABASE_URL` and `SUPABASE_DB_URL` are local.

`psql` must be on your `PATH`: `test/support/sql.ts` uses it with
`SUPABASE_DB_URL` to reach what the API and the service-role client can't,
such as `auth.users`, `cron.job` and the purge's `WARNING` messages.

`npm run typecheck` type-checks `src/` and `test/`.

Two exceptions to testing over HTTP:

- `test/anomalyDetection.test.ts` calls `anomalyDetectionService` directly,
  because the order the model receives its rows in, and restoring `Math.random`
  when the model throws, can't be observed through the API. It also holds the
  unit tests ticket 26 asks for: both methods report their name and sample size.
- `test/insights.test.ts` has one unit test of `computeBaselines` (the median
  Baseline), also asked for by ticket 26.

Don't add other tests below the HTTP seam on their precedent.

Test users get `@test.invalid` emails, so they never collide with the
personas' `@example.invalid` accounts.

Each test creates its own users with `test/support/users.ts`:
`createAnonymousUser()` (a demo visitor), which returns `{ id, accessToken }`,
and `createRegisteredUser({ name? })` (admin-created and confirmed, as after
sign-up; `name` goes in the signup metadata), which returns
`{ id, accessToken, email }`.
`startApi().requestAs(user, …)` sends that token as `Authorization: Bearer`.

`test/support/databaseReads.ts` records which tables a request reads (GET or
HEAD) and in how many sequential rounds, by watching Node's `fetch`. A chain of
reads beside a slower read counts as one round. `test/pageData.test.ts` uses it.

## Authentication

Every `/api/*` route requires a Supabase access token in
`Authorization: Bearer <jwt>`, except `GET /api/invitations/by-token/:token`
and `POST /api/invitations/by-token/:token/signup`, where the token in the link
is the credential (both are rate limited per client IP); `/health` is public. `requireUser` verifies it
with `supabase.auth.getClaims()`, locally against the project's JWKS when the
project uses asymmetric signing keys (otherwise it falls back to a network call
per request). Routes read the caller with `getUserId(req)` and
`isAnonymous(req)` from `src/utils/auth.ts`.

The scripts in `src/test/` are older ad-hoc scripts and are not part of the suite.

## Email delivery

Invitation emails go through `mailerFromEnv()` (`src/lib/mailer.ts`). By default
it sends SMTP to the local Mailpit (`SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM`). With
`MAIL_PROVIDER=brevo` it uses Brevo's HTTP API instead (Render's free tier
blocks SMTP): `BREVO_API_KEY` and `BREVO_SENDER_EMAIL` (the app-only address
verified in Brevo) are required, and the server refuses to start without them.
The display name is always "Flowsight". The API key is read from env only and
never logged. A send Brevo refuses, including its 300-per-day cap, is reported
as `not_delivered` and the Invitation is kept. See `.env.example`.

Invite links start with `FRONTEND_URL` (default `http://localhost:5173`; set it
in production). `INVITATION_TOKEN_KEY` is optional and encrypts the stored copy
of each token; unset or blank, the key is derived from the service-role key.

A Workspace sends at most 50 Invitation emails in 24 hours, resends included.
The preview and sign-up routes allow 60 and 10 requests per client IP per 15
minutes. `TRUST_PROXY_HOPS` says how many proxies are in front of the server
(default 1 on Render, otherwise none).
