import { randomUUID } from "crypto";
import { supabase } from "../lib/supabaseClient";
import { AppError } from "../lib/errors";
import { createDemoData, DEMO_PROJECT_IDS, FIXTURE_VISITOR_ID } from "../demo/demoData";
import type { RoleType } from "../types/database";

/**
 * Seeds a Demo Workspace with the fixture's Atlas Mobile Launch Project
 * (spec §5.4). `now` is injected so tests are deterministic.
 */

export interface DemoWorkspaceSetup {
  workspaceId: string;
  /** Project to open first: Atlas, else the oldest remaining Project, else null. */
  projectId: string | null;
}

/**
 * The latest Atlas event (creation or history) in the fixture. Seeding shifts
 * every timestamp and date by whole weeks so this lands 0–7 days before `now`.
 * Adding a later fixture event means moving this anchor.
 */
const FIXTURE_ANCHOR = new Date("2026-09-25T09:00:00Z");

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** Every Demo Workspace's Personas and their Workspace Roles. Noah has no Atlas Role. */
const PERSONA_WORKSPACE_ROLES: ReadonlyArray<{ userId: string; role: RoleType }> = [
  { userId: "22222222-2222-2222-2222-222222222222", role: "admin" }, // Priya Nair
  { userId: "33333333-3333-3333-3333-333333333333", role: "editor" }, // Mateo Silva
  { userId: "44444444-4444-4444-4444-444444444444", role: "editor" }, // Jordan Lee
  { userId: "55555555-5555-5555-5555-555555555555", role: "editor" }, // Lina Patel
  { userId: "66666666-6666-6666-6666-666666666666", role: "viewer" }, // Noah Kim
];

/**
 * Seeds the Workspace unless it has ever had a Project (soft-deleted ones
 * count, DM-7), so a deleted Atlas stays deleted. At most one seed per
 * Workspace runs at a time. If seeding fails, the Workspace's data is purged
 * and a 500 is thrown, so the caller can safely retry. If that purge fails
 * too, the next call finishes it before seeding.
 */
export async function seedDemoWorkspace(
  userId: string,
  workspaceId: string,
  now: Date
): Promise<DemoWorkspaceSetup> {
  return withWorkspaceLock(workspaceId, async () => {
    await finishPendingPurge(workspaceId);
    if (!(await hasAnyProject(workspaceId))) {
      await seedOrPurge(userId, workspaceId, now);
    }
    return { workspaceId, projectId: await findMainProjectId(workspaceId) };
  });
}

// ---------------------------------------------------------------------------
// Per-Workspace lock

const workspaceLocks = new Map<string, Promise<unknown>>();

/**
 * Runs `task` once every earlier task for the same Workspace has settled.
 * The lock lives in this process: the backend runs as a single instance.
 */
function withWorkspaceLock<T>(workspaceId: string, task: () => Promise<T>): Promise<T> {
  const previous = workspaceLocks.get(workspaceId) ?? Promise.resolve();
  const current = previous.catch(() => undefined).then(task);
  workspaceLocks.set(workspaceId, current);
  const release = () => {
    if (workspaceLocks.get(workspaceId) === current) workspaceLocks.delete(workspaceId);
  };
  current.then(release, release);
  return current;
}

// ---------------------------------------------------------------------------
// Reading the Workspace

async function hasAnyProject(workspaceId: string): Promise<boolean> {
  const { count, error } = await supabase
    .from("project")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);
  if (error) throw new AppError(error.message, 500);
  return (count ?? 0) > 0;
}

/**
 * The oldest non-deleted Project. Atlas's creation date is weeks before any
 * Project the visitor creates, so this is Atlas while it exists.
 */
async function findMainProjectId(workspaceId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("project")
    .select("id")
    .eq("workspace_id", workspaceId)
    .eq("is_deleted", false)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw new AppError(error.message, 500);
  return data?.id ?? null;
}

// ---------------------------------------------------------------------------
// Seeding

async function seedOrPurge(userId: string, workspaceId: string, now: Date) {
  const seed = buildAtlasSeed(userId, workspaceId, now);
  try {
    await seedSteps.writeSeed(workspaceId, seed);
  } catch (err) {
    console.error("Demo seed failed; purging the Workspace's data", err);
    try {
      await seedSteps.purgeWorkspaceData(workspaceId);
    } catch (purgeErr) {
      console.error("Purging after a failed demo seed failed; the next setup retries it", purgeErr);
      pendingPurges.add(workspaceId);
    }
    throw new AppError("Setting up the demo failed. Please try again.", 500);
  }
}

/**
 * Workspaces left half-seeded because the purge after a failed seed failed
 * too. Their leftover Project would make every later setup a no-op, so the
 * next setup purges them first. Held in this process, like the lock.
 */
const pendingPurges = new Set<string>();

async function finishPendingPurge(workspaceId: string) {
  if (!pendingPurges.has(workspaceId)) return;
  await seedSteps.purgeWorkspaceData(workspaceId);
  pendingPurges.delete(workspaceId);
}

/** Deletes every Project in the Workspace and everything under it (spec §5.5). */
async function purgeWorkspaceData(workspaceId: string) {
  const { error } = await supabase.rpc("purge_workspace_data", { p_workspace_id: workspaceId });
  if (error) throw new AppError(error.message, 500);
}

type AtlasSeed = ReturnType<typeof buildAtlasSeed>;

/**
 * Selects Atlas and everything under it from a fresh fixture copy, with fresh
 * IDs, the fixture's user mapped onto `userId` (Personas keep their IDs), and
 * every timestamp and date shifted to look current at `now`.
 */
function buildAtlasSeed(userId: string, workspaceId: string, now: Date) {
  const fixture = createDemoData();
  const atlasId = DEMO_PROJECT_IDS.atlas;

  const freshIds = new Map<string, string>();
  const id = (fixtureId: string) => {
    let fresh = freshIds.get(fixtureId);
    if (!fresh) {
      fresh = randomUUID();
      freshIds.set(fixtureId, fresh);
    }
    return fresh;
  };
  const optionalId = (fixtureId: string | null) => (fixtureId ? id(fixtureId) : null);
  const user = (fixtureUserId: string | null) =>
    fixtureUserId === FIXTURE_VISITOR_ID ? userId : fixtureUserId;

  const offsetMs = Math.floor((now.getTime() - FIXTURE_ANCHOR.getTime()) / WEEK_MS) * WEEK_MS;
  const shift = (timestamp: string) => new Date(Date.parse(timestamp) + offsetMs).toISOString();
  const optionalShift = (timestamp: string | null) => (timestamp ? shift(timestamp) : null);

  const project = fixture.projects.find((row) => row.id === atlasId)!;
  const tasks = fixture.tasks.filter((row) => row.project_id === atlasId);
  const atlasTaskIds = new Set(tasks.map((row) => row.id));
  const inAtlas = (taskId: string | null) => taskId !== null && atlasTaskIds.has(taskId);

  const taskRows = tasks.map((task) => ({
    ...task,
    id: id(task.id),
    project_id: id(atlasId),
    section_id: optionalId(task.section_id),
    parent_task_id: optionalId(task.parent_task_id),
    created_by: user(task.created_by),
    updated_by: user(task.updated_by)!,
    created_at: shift(task.created_at),
    updated_at: shift(task.updated_at),
    start_date: optionalShift(task.start_date),
    due_date: optionalShift(task.due_date),
  }));

  return {
    workspaceName: fixture.workspaces[0].name,
    project: {
      ...project,
      id: id(atlasId),
      workspace_id: workspaceId,
      created_by: user(project.created_by),
      created_at: shift(project.created_at),
    },
    projectMembers: fixture.projectMembers
      .filter((row) => row.project_id === atlasId)
      .map((row) => ({ ...row, id: id(row.id), project_id: id(atlasId), user_id: user(row.user_id) })),
    sections: fixture.sections
      .filter((row) => row.project_id === atlasId)
      .map((row) => ({
        ...row,
        id: id(row.id),
        project_id: id(atlasId),
        created_at: optionalShift(row.created_at),
      })),
    parentTasks: taskRows.filter((row) => row.parent_task_id === null),
    subtasks: taskRows.filter((row) => row.parent_task_id !== null),
    taskAssignees: fixture.taskAssignees
      .filter((row) => inAtlas(row.task_id))
      .map((row) => ({ ...row, id: id(row.id), task_id: optionalId(row.task_id), user_id: user(row.user_id) })),
    taskDependencies: fixture.taskDependencies
      .filter((row) => inAtlas(row.blocking_task_id) && inAtlas(row.blocked_task_id))
      .map((row) => ({
        ...row,
        id: id(row.id),
        blocking_task_id: optionalId(row.blocking_task_id),
        blocked_task_id: optionalId(row.blocked_task_id),
        created_at: optionalShift(row.created_at),
      })),
    taskHistory: fixture.taskHistory
      .filter((row) => inAtlas(row.task_id))
      .map((row) => ({
        ...row,
        id: id(row.id),
        task_id: id(row.task_id),
        user_id: user(row.user_id),
        actor_id: user(row.actor_id),
        created_at: shift(row.created_at),
      })),
    assigneeEvents: fixture.assigneeEvents
      .filter((row) => inAtlas(row.task_id))
      .map((row) => ({
        ...row,
        id: id(row.id),
        task_id: optionalId(row.task_id),
        project_id: optionalId(row.project_id),
        user_id: user(row.user_id),
        actor_id: user(row.actor_id),
        from_value: user(row.from_value),
        to_value: user(row.to_value),
        created_at: shift(row.created_at),
      })),
  };
}

async function writeSeed(workspaceId: string, seed: AtlasSeed) {
  await upsertPersonaMemberships(workspaceId);
  await check(supabase.from("workspace").update({ name: seed.workspaceName }).eq("id", workspaceId));

  // FK order; every row keeps its fixture position.
  await check(supabase.from("project").insert(seed.project));
  await check(supabase.from("project_members").insert(seed.projectMembers));
  await check(supabase.from("section").insert(seed.sections));
  await check(supabase.from("task").insert(seed.parentTasks));
  await check(supabase.from("task").insert(seed.subtasks));
  await check(supabase.from("task_assignees").insert(seed.taskAssignees));
  await check(supabase.from("task_dependencies").insert(seed.taskDependencies));

  await replaceGeneratedHistory(seed);
}

/** Adds the Personas to the Workspace, or restores their seeded Roles. */
async function upsertPersonaMemberships(workspaceId: string) {
  await check(
    supabase.from("workspace_members").upsert(
      PERSONA_WORKSPACE_ROLES.map(({ userId, role }) => ({
        workspace_id: workspaceId,
        user_id: userId,
        role,
      })),
      { onConflict: "workspace_id,user_id" }
    )
  );
}

/**
 * The insert triggers stamped Task History and assignee events with the
 * current time; swap them for the fixture's curated, time-shifted history.
 */
async function replaceGeneratedHistory(seed: AtlasSeed) {
  const taskIds = [...seed.parentTasks, ...seed.subtasks].map((task) => task.id);
  await check(supabase.from("task_history").delete().in("task_id", taskIds));
  await check(supabase.from("assignee_event").delete().in("task_id", taskIds));
  await check(supabase.from("task_history").insert(seed.taskHistory));
  await check(supabase.from("assignee_event").insert(seed.assigneeEvents));
}

/**
 * The steps that write to the database, behind an object so tests can inject
 * failures. Not part of the module's interface; production code never swaps them.
 */
export const seedSteps = { writeSeed, purgeWorkspaceData };

async function check(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new Error(error.message);
}
