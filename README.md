# PM App

**A project-management workspace for organising tasks, dependencies, and team workflow signals in one place.**

**---**

## Contents

- [What is PM App?](#what-is-pm-app)
- [What you can do](#what-you-can-do)
- [Try the demo](#try-the-demo)
- [Using the app](#using-the-app)
- [Built with](#built-with)
- [Developing locally](#developing-locally)

**---**

## What is PM App?

PM App is a full-stack project-management application for organising work across workspaces, projects, sections, and tasks. It combines everyday project tracking with a lightweight workflow-intelligence layer that uses task history and team activity to identify unusual waiting, handoff, and workload patterns.

The application keeps the frontend separate from the database: React communicates with a Node.js and Express API, and the API is responsible for authorization, business logic, analytics, and Supabase access.

## What you can do

- **Manage workspaces and projects:** Create workspaces and projects, organise projects into sections, and manage project members.
- **Track tasks:** Create and update tasks with descriptions, priorities, statuses, start dates, due dates, and risk scores.
- **Organize subtasks:** Create subtasks within a task and expand them from the task table.
- **Assign work:** Assign tasks to project members and inspect assignment activity.
- **Manage dependencies:** Mark tasks as blocking or blocked by other tasks, view related task status and date information, and detect dependency conflicts.
- **Review task history:** Inspect status changes, waiting or blocked time, and activity associated with a task.
- **Understand project health:** View project progress, status distribution, stalled work, overdue work, and other health indicators.
- **Review workflow signals:** Project intelligence identifies potential waiting, assignee-handoff, and focus/concurrency anomalies and explains them in readable narratives.
- **Explore without signing in:** Choose **Try the demo** to get a private, preloaded Workspace with sample tasks, history, assignments, dependencies, and workflow signals.

## Try the demo

Open `/` and choose **Try the demo**. You become a Demo Visitor without signing up, and the backend seeds your own Demo Workspace in the database with the *Atlas Mobile Launch* project: task statuses, assignees, dependencies, history records, and data designed to produce waiting, handoff, and focus signals. The demo runs on the same routes and services as the rest of the app.

Your changes are private to you. **Reset demo** in the banner restores the sample data, and a Demo Workspace is deleted, with everything in it, about a week after it was created.

## Using the app

1. **Start with Home:** Review your workspaces, projects, project progress, and assigned tasks.
2. **Open a project:** Select a project from the sidebar to view its overview, health, progress, sections, and workflow signals.
3. **Open a section:** Use the task table to sort tasks, inspect assignees, review priorities and due dates, and expand subtasks.
4. **Open a task:** Use the task detail dialog to edit task information, update status, manage assignees, inspect history, and manage dependencies.
5. **Review project intelligence:** Open a project overview to inspect the workflow patterns detected from task history, status transitions, waiting time, handoffs, and user concurrency.

## Built with

PM App uses React 19 and TypeScript with Vite, Tailwind CSS, shadcn/ui components, TanStack React Query, TanStack React Table, and Axios on the frontend.

The backend uses Node.js, Express, and TypeScript. Supabase PostgreSQL stores users, workspaces, projects, sections, tasks, assignments, history, dependencies, and persisted project insights. The backend uses the Supabase service-role client; the browser communicates with the API and does not access Supabase directly.

Workflow intelligence is implemented as a backend pipeline with separate data-loading, feature-extraction, anomaly-detection, and narrative-generation services. Waiting, handoff, and focus metrics are derived from historical workflow data. IQR-based upper-fence detection is used for smaller samples, while an in-memory Isolation Forest is used for larger samples. Dependency relationships are handled as a separate blocking-relationship feature and are not used as anomaly-detection inputs.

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
