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

## The thinking behind Flowsight

A task board can tell you that something has been "in progress" for nine days. It can't tell you what happened in those nine days. Was it waiting on someone? Passed between three people? Quietly forgotten? I wanted to explore how much of that story a project's own history could tell.

I was also interested in how teams keep all their moving parts together, and how a system could help them understand their work without telling them how to do it.

### Behind every number is a person

An insight about someone's work also says something about the person doing it. I didn't want the app judging people against arbitrary standards, so it looks for unusual patterns within each project's own history. Teams work at different speeds, and I didn't think one universal threshold could account for that. I wanted the insights to be useful without pretending to know more than the data could tell us.

### Building a foundation I could rely on

Early on, I decided to record task changes with database triggers, rather than relying on every API endpoint to remember to do it. That history became the foundation for the insights, task timelines and audit log.

As the app grew, I also had to think about what happens when several people act at once: edits that overwrite each other, or dependencies that form a loop. I wanted protection against these problems to be built into how changes are saved, not left to people noticing them.

### Changing my mind

Not every decision survived, and I'm glad some didn't.

- **I cut a feature that worked.** It ranked which tasks to finish first, but it largely repeated the insights and relied on rules users couldn't see. I didn't want to give people recommendations they couldn't understand or question.
- **I rebuilt the demo days after finishing it.** The first version used in-memory sample data, separate from the actual app. I replaced it with temporary workspaces on the real system, so visitors could try the app itself rather than a simulation.
- **I made the insights reproducible.** The anomaly detection model uses randomness, and at first I thought fixing its seed was too invasive. Then I watched insights appear and disappear when nothing meaningful had changed. In one case, an insight showed up in only 18 of 30 recalculations of the same data. I reconsidered: the same data should give the same results.

I try to understand why something isn't working before deciding what to do next. Sometimes it needs to be improved. Sometimes it needs to go.

### Trade-offs behind the decisions

Both of these solved a problem and gave me something new to deal with.

- **Two ways of detecting anomalies.** With fewer than 15 samples, a machine-learning model doesn't have enough data to find reliable patterns, so I use simpler IQR-based statistics. Above that, Isolation Forest can pick up less obvious anomalies. Each suits the amount of data it gets, but I now have two methods to maintain.
- **Fixed templates instead of AI-written insights.** AI would have sounded more natural, but it might also have overstated what the data shows. With templates, every explanation comes from values the app actually calculated. They can sound a bit repetitive, and I accepted that.

### When I brought in new tools

I'd rather add a tool because I have a problem it can solve than add it for its own sake.

- **TanStack Query:** Pages were getting slow. I added caching and parallel queries, along with timing logs so I could see where the time was going.
- **Claude Code:** With the core of the app in place, I wanted to learn how to make AI part of a disciplined engineering workflow, not just a quick way to generate code. I moved to spec-driven development: specs and design documents first, a shared glossary to keep terms consistent, work split into scoped tickets, and automated tests to verify the results. Most of the later work was built this way.
- **GitHub Actions:** I set up CI so the automated tests would run on every push.

### Working isn't the same as correct

I had planned for two people editing the same task from the beginning. But I missed the same kind of problem in my own audit log, where each entry links to the one before it and simultaneous changes could break the chain. I fixed it with database-level protection and retries.

That changed how I think about correctness. It's not enough for a safeguard to exist or a test to pass. I need to understand what it actually guarantees, what it doesn't check, and where my assumptions might still be wrong.

I'm still learning to ask those questions earlier, rather than waiting for something to expose them.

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
