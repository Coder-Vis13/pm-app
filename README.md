# Flowsight

**Project management with built-in workflow insights: spot stalled tasks, frequent handoffs, and overloaded teammates.**

**Live app: [pm-app-web-o852.onrender.com](https://pm-app-web-o852.onrender.com/)**. Choose **Try the demo** for your own private workspace with sample data. One click, no sign-up.

---

## Contents

- [What is Flowsight?](#what-is-flowsight)
- [What you can do](#what-you-can-do)
- [Try the demo](#try-the-demo)
- [Using the app](#using-the-app)
- [Built with](#built-with)
- [Architecture](#architecture)
- [Developing locally](#developing-locally)

---

## What is Flowsight?

Flowsight is a full-stack project-management application for organising work across workspaces, projects, sections, and tasks. It combines everyday project tracking with Insights: findings, drawn from Task History, about Tasks that sit idle or change hands unusually often and Members spread across unusually many Tasks.

The application keeps the frontend separate from the database: React communicates with a Node.js and Express API, and the API is responsible for authorization, business logic, analytics, and Supabase access.

## What you can do

- **Manage workspaces and projects:** Create workspaces and projects, organise projects into sections, and manage project members.
- **Track tasks:** Create and update tasks with descriptions, priorities, statuses, start dates, and due dates.
- **Organize subtasks:** Create subtasks within a task and expand them from the task table.
- **Assign work:** Assign tasks to project members and inspect assignment activity.
- **Manage dependencies:** Mark tasks as blocking or blocked by other tasks, view related task status and date information, and detect dependency conflicts.
- **Review task history:** Inspect status changes, waiting or blocked time, and activity associated with a task.
- **Understand project health:** View project progress, status distribution, stalled work, overdue work, and other health indicators.
- **Review Insights:** Waiting, Handoff, and Focus Insights flag Tasks and Members that are unusual for their Project, each with a plain-language Narrative.
- **Explore without signing in:** Choose **Try the demo** to get a private, preloaded Workspace with sample tasks, history, assignments, dependencies, and Insights.

## Try the demo

Open the live app (linked at the top) and choose **Try the demo**. You become a Demo Visitor without signing up, and the backend seeds your own Demo Workspace in the database with the *Atlas Mobile Launch* project: task statuses, assignees, dependencies, history records, and data designed to produce Waiting, Handoff, and Focus Insights. The demo runs on the same routes and services as the rest of the app.

A two-minute tour:

1. **Project overview:** project health, progress by status and section, and the Insights panel.
2. **Build & Test section:** the task table, with priorities, due dates, assignees and dependency counts.
3. **A task:** open *Implement mobile onboarding* to see its subtasks, dependencies and activity history.
4. **Change something:** edit a task, then use **Reset demo** in the banner to restore the sample data.

Your changes are private to you. **Reset demo** in the banner restores the sample data, and a Demo Workspace is deleted, with everything in it, about a week after it was created.

## Using the app

1. **Start with Home:** Review your workspaces, projects, project progress, and assigned tasks.
2. **Open a project:** Select a project from the sidebar to view its overview, health, progress, sections, and Workflow Signals.
3. **Open a section:** Use the task table to sort tasks, inspect assignees, review priorities and due dates, and expand subtasks.
4. **Open a task:** Use the task detail dialog to edit task information, update status, manage assignees, inspect history, and manage dependencies.
5. **Review Insights:** Open a project overview to see the Insights derived from Task History, alongside the Workflow Signals: total Idle Time, number of Handoffs, and number of Members with a Focus Insight.

## Built with

Flowsight uses React 19 and TypeScript with Vite, Tailwind CSS, shadcn/ui components, TanStack React Query, TanStack React Table, and Axios on the frontend.

The backend uses Node.js, Express, and TypeScript. Supabase PostgreSQL stores users, workspaces, projects, sections, tasks, assignments, history, dependencies, and persisted project insights. The backend uses the Supabase service-role client; the browser uses Supabase only to sign in and reads all data through the API.

The live app runs on Render (the frontend as a static site, the API as a Node web service) with Supabase for Postgres and auth.

Insights come from a backend pipeline with separate data-loading, feature-extraction, outlier-detection, and Narrative-generation services. Waiting, Handoff, and Focus Insights are derived from Task History. IQR-based upper-fence detection is used for smaller samples, while an in-memory Isolation Forest is used for larger samples. Dependency relationships are handled as a separate blocking-relationship feature and are not used as outlier-detection inputs.

## Architecture

```
Browser (React) ── Supabase Auth (sign-in only, anon key)
   │  Authorization: Bearer <access token>
   ▼
Express API ── verifies the token, then checks every Workspace and Project Role itself
   │  service-role key
   ▼
Postgres ── RLS on every table, with no policies
```

The Express API is the only authorization layer; the browser's anon key keeps its default table grants, but RLS with no policies gives it no rows to read or write. **Try the demo** signs the Demo Visitor in as a Supabase anonymous user and seeds their own Demo Workspace, which then runs on the same code as every other Workspace.

Why, and what was rejected: [ADR-0002](docs/adr/0002-demo-via-anonymous-auth-demo-workspaces.md). Tables, triggers, access rules and the purge functions: [`backend/src/db_schema.md`](backend/src/db_schema.md).

## Developing locally

### Prerequisites

- Node.js and npm
- A Supabase project, either hosted or local
- Supabase CLI if you want to apply the repository migrations from the command line

### Installation

```bash
npm install --prefix backend
npm install --prefix frontend
```

### Configuration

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

The API accepts only a Supabase access token (`Authorization: Bearer`). Open `/` and choose **Try the demo** to sign in anonymously; this needs anonymous sign-ins enabled in the Supabase project.

### Prepare the database

The database migrations are stored in `supabase/migrations`. With the Supabase CLI linked to the intended project, apply them with:

```bash
supabase link --project-ref <project-ref>
supabase db push
```

You can also apply the migration files through the Supabase dashboard. Do not commit `.env` files or expose the service-role key in frontend configuration.

### Run the app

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

### Build and lint

```bash
cd backend
npm run build

cd ../frontend
npm run build
npm run lint
```
