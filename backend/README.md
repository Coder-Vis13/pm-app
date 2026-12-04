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

No `.env` is needed. `test/support/localStack.ts` runs before every test file,
reads `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_ANON_KEY` from
`supabase status -o env`, and refuses to run if the URL isn't local.

Each test creates its own users with `test/support/users.ts`:
`createAnonymousUser()` (a demo visitor) and `createRegisteredUser()`
(admin-created, non-anonymous). Both return `{ id, accessToken }`.

The scripts in `src/test/` are older ad-hoc scripts and are not part of the suite.
