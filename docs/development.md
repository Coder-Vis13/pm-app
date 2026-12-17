# Developing locally

## Prerequisites

- Node.js and npm
- A Supabase project, either hosted or local
- Supabase CLI if you want to apply the repository migrations from the command line

## Installation

```bash
npm install --prefix backend
npm install --prefix frontend
```

## Configuration

Create `backend/.env`:

```ini
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<supabase-service-role-key>
PORT=3001
```

Create `frontend/.env`:

```ini
VITE_API_URL=http://localhost:3001
VITE_SUPABASE_URL=<your-supabase-project-url>
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-or-publishable-key>
```

The API accepts only a Supabase access token (`Authorization: Bearer`), apart from `/health` and the two invite-link routes that preview an Invitation and sign up from it. Open `/` and choose **Try the demo** to sign in anonymously; this needs anonymous sign-ins enabled in the Supabase project.

## Prepare the database

The database migrations are stored in `supabase/migrations`. With the Supabase CLI linked to the intended project, apply them with:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

You can also apply the migration files through the Supabase dashboard. Do not commit `.env` files or expose the service-role key in frontend configuration.

## Run the app

Start the backend in one terminal:

```bash
cd backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The frontend requires the backend to be running and an accessible Supabase project with anonymous sign-ins enabled.

## Try Invitations locally

Locally, no email leaves your machine: Invitation and sign-up confirmation emails are both caught by Mailpit, which runs as part of the local Supabase stack (Docker must be running).

1. From the repository root, start the stack and print its keys:

   ```bash
   supabase start
   supabase status -o env
   ```

   If the stack was already running, `supabase migration up` applies newer migrations and keeps local data, and `supabase stop` followed by `supabase start` picks up changes to `supabase/config.toml`.

2. Point the app at the local stack: in `backend/.env`, set `SUPABASE_URL` to `API_URL` and `SUPABASE_SERVICE_ROLE_KEY` to `SERVICE_ROLE_KEY`; in `frontend/.env`, set `VITE_SUPABASE_URL` to `API_URL` and `VITE_SUPABASE_ANON_KEY` to `ANON_KEY`. Leave `MAIL_PROVIDER` unset, so the backend sends to Mailpit (SMTP on port 54325).
3. [Run the app](#run-the-app). Invite links use `http://localhost:5173`; if Vite picks another port, set `FRONTEND_URL` in `backend/.env` to match.
4. Sign up, then open Mailpit at `http://127.0.0.1:54324` and follow the confirmation link.
5. Choose **Members** in the sidebar, then **Invite members**, and enter any address.
6. Open the email in Mailpit and open its link in a private window. An address with no account signs up right there; an existing account signs in and chooses **Accept**.

The pending list on the Members page has **Copy link**, **Resend** (once a minute per Invitation) and **Cancel**. A Workspace can send 50 Invitation emails in 24 hours.

## Invitation email in production

Render's free tier blocks SMTP, so production sends through Brevo's HTTP API. Set these on the backend service:

| Variable | Value |
| --- | --- |
| `MAIL_PROVIDER` | `brevo` |
| `BREVO_API_KEY` | A Brevo API key (not the SMTP key). Secret; never commit it. |
| `BREVO_SENDER_EMAIL` | The app-only address verified as a sender in Brevo. |
| `FRONTEND_URL` | The frontend's public URL. Invite links are built from it and default to `http://localhost:5173`. |
| `TRUST_PROXY_HOPS` | Optional. Proxies in front of the server, used to rate limit each client by IP. Defaults to 1 on Render. |
| `INVITATION_TOKEN_KEY` | Optional secret that encrypts the stored copy of each link. Without it, the key is derived from the service-role key. Changing the key in use means the next **Copy link** replaces an Invitation's emailed link. |

The server refuses to start if `MAIL_PROVIDER=brevo` and either Brevo value is missing. Brevo's free plan allows 300 emails a day; a refused Invitation is kept and shown as not delivered, and **Copy link** is the fallback. Some emails may land in spam.

## Run the tests

The backend tests need the local Supabase stack running (`supabase start` from the repository root). They read its keys from `supabase status` and refuse to run against anything that isn't local, so a `.env` pointing at a hosted project is never touched.

```bash
cd backend
npm test
```

The same command runs in CI on every push (`.github/workflows/backend-tests.yml`), against a fresh local Supabase stack.

## Build and lint

```bash
cd backend
npm run build

cd ../frontend
npm run build
npm run lint
```
