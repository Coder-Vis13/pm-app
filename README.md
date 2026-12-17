# Flowsight

[![Backend tests](https://github.com/Coder-Vis13/pm-app/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/Coder-Vis13/pm-app/actions/workflows/backend-tests.yml)

**Project management that tells you where work is getting stuck.**

Flowsight is a full-stack project management app. Alongside the usual projects, tasks, subtasks and dependencies, it reads each project's task history and points out what's unusual: tasks that sit idle far longer than the rest, tasks that keep changing hands, and teammates spread across too many tasks at once.

**[Try the live app](https://pm-app-web-o852.onrender.com/)** and choose **Try the demo**. You get your own private workspace full of sample data, with no sign-up.

![Flowsight demo: project overview and insights, the task table, and a task's subtasks and dependencies](docs/images/demo.gif)

## What you can do

- **Organise work** into workspaces, projects and sections, with tasks, subtasks, priorities, assignees and due dates.
- **Link tasks with dependencies**, and see what each task is blocking or blocked by.
- **Follow a task's history**: every status change, reassignment and stretch of waiting.
- **See project health**: progress, overdue and stalled work, and insights that explain in plain language what's unusual and by how much.
- **Invite teammates** by email, with a role that decides what they can see and change.

## A two-minute tour

1. Open the live app and choose **Try the demo**. You land in a sample project, *Atlas Mobile Launch*.
2. The **project overview** shows health, progress and the insights panel.
3. Open the **Build & Test** section to see the task table, then open *Implement mobile onboarding* for its subtasks, dependencies and history.
4. Edit anything you like. **Reset demo** in the banner puts the sample data back, and the whole demo workspace is deleted after a week.

## Engineering highlights

- **The API is the only way to the data.** The Express API checks each user's workspace and project role on every request. PostgreSQL row-level security is on for every table with no policies, so the browser's public key can't read or write anything directly. A test checks this for every table. [Why this design](docs/adr/0002-demo-via-anonymous-auth-demo-workspaces.md)
- **Data stays correct when people edit at once.** Edits carry the version they were based on, and a stale one is rejected with `409 Conflict` instead of silently overwriting someone else's change. New dependencies go through a recursive SQL check, run under a lock, so tasks can never block each other in a loop. [How the client handles conflicts](backend/src/notes/concurrency.md)
- **Insights come from real statistics.** A backend pipeline turns task history into measures such as idle time and handoffs, then flags outliers: IQR for small projects and an Isolation Forest model once there's enough data. The same data always gives the same results. [The detection code](backend/src/services/anomalyDetectionService.ts)
- **Task history is tamper-evident.** Database triggers log every task change, and signed-up users' changes are sealed into a SHA-256 hash chain, so any later alteration of past records can be detected. [The audit chain](backend/src/services/auditService.ts)
- **The demo is the real app.** Each visitor is signed in anonymously and gets their own seeded workspace, running on the same routes and database as everyone else. It replaced a shared in-memory demo that leaked data between visitors and needed about 1,500 lines of duplicate code.

## Architecture

```mermaid
flowchart LR
    browser["React app"] -- "sign-in only" --> auth["Supabase Auth"]
    browser -- "access token" --> api["Express API<br/>checks every role"]
    api -- "service-role key" --> db[("PostgreSQL<br/>row-level security, no policies")]
```

The React frontend talks only to the Express API. The API verifies the user's token, checks their role, runs the business logic and the insights pipeline, and is the only thing that reads or writes the database. Invitations are the app's own table and emails rather than Supabase's built-in invites ([why](docs/adr/0003-workspace-invitations-in-our-own-table.md)).

## Testing

The backend has 200+ automated tests, written with Node's built-in test runner. Most are integration tests: each starts the real API against a local Supabase database and signs in real test users, so permissions, isolation between users, invitations and the demo cleanup are tested through real HTTP requests. Unit tests cover the anomaly detection and the email sender.

Continuous integration runs the whole suite on every push. [A GitHub Actions workflow](.github/workflows/backend-tests.yml) starts a local Supabase stack (Postgres, Auth and the REST API), applies the migrations and runs the tests against it, so the checks that matter most, such as permissions, data isolation and the audit chain, are exercised on every change. Failing tests are listed on the run's summary page.

## Built with

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query and TanStack Table
- **Backend:** Node.js, Express, TypeScript
- **Database and auth:** PostgreSQL and Auth on Supabase
- **Hosting:** Render (static frontend and Node web service), with Brevo for email

## Running it locally

You need Node.js, Docker and the Supabase CLI.

```bash
npm install --prefix backend
npm install --prefix frontend
supabase start        # local Postgres, Auth and a mail catcher
```

Fill in `backend/.env` and `frontend/.env` with the keys `supabase status -o env` prints, then run `npm run dev` in both `backend/` and `frontend/`. Run the tests with `npm test` in `backend/`.

Full setup, environment variables and production email: [docs/development.md](docs/development.md).

## Further reading

- [Architecture decisions](docs/adr/): what was chosen, what was rejected and why
- [Database schema](backend/src/db_schema.md): tables, triggers and access rules
- [Glossary](docs/glossary.md): what each term in the app means
