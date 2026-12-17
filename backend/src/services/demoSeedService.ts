import { randomUUID } from "crypto";
import { supabase } from "../lib/supabaseClient";
import { AppError } from "../lib/errors";
import {
  createDemoData,
  DEMO_PROJECT_IDS,
  FIXTURE_ANCHOR,
  FIXTURE_VISITOR_ID,
  PERSONA_WORKSPACE_ROLES,
  type DemoData,
} from "../demo/demoData";
import type {
  AssigneeEvent,
  Project,
  ProjectMember,
  Section,
  Task,
  TaskAssignee,
  TaskDep,
  TaskHistory,
} from "../types/database";

/**
 * Seeds a Demo Workspace with the fixture's Atlas Mobile Launch Project
 * (spec §5.4). `now` is injected so tests are deterministic.
 */

export interface DemoWorkspaceSetup {
  workspaceId: string;
  /** Project to open first: Atlas, else the oldest remaining Project, else null. */
  projectId: string | null;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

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
    const projectId = (await hasAnyProject(workspaceId))
      ? await findMainProjectId(workspaceId)
      : await seedOrPurge(userId, workspaceId, now, "Setting up the demo failed. Please try again.");
    return { workspaceId, projectId };
  });
}

/**
 * Reset demo (DM-16): purges the Workspace's data, then seeds Atlas again
 * with fresh IDs. Takes the same per-Workspace lock as setup. If seeding
 * fails, the data is already purged and a 500 is thrown; retrying is safe.
 */
export async function resetDemoWorkspace(
  userId: string,
  workspaceId: string,
  now: Date
): Promise<DemoWorkspaceSetup & { projectId: string }> {
  return withWorkspaceLock(workspaceId, async () => {
    await purge(workspaceId);
    const projectId = await seedOrPurge(userId, workspaceId, now, "Resetting the demo failed. Please try again.");
    return { workspaceId, projectId };
  });
}

// ---------------------------------------------------------------------------
// Per-Workspace lock

const workspaceLocks = new Map<string, Promise<unknown>>();

/**
 * Runs `task` once every earlier task for the same Workspace has settled.
 * Setup and reset both run under it.
 *
 * Assumes a single backend instance: the lock lives in this process's memory,
 * so a second instance would not see it.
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
 * The oldest non-deleted Project, which is Atlas while it exists: seeding
 * shifts Atlas's creation date to weeks before setup, and every Project the
 * visitor creates afterwards is stamped with its real creation time. Atlas's
 * ID is a fresh UUID stored nowhere, so there is no simpler explicit lookup.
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

/** Seeds Atlas and returns its ID, or purges and throws a 500 with `failureMessage`. */
async function seedOrPurge(
  userId: string,
  workspaceId: string,
  now: Date,
  failureMessage: string
): Promise<string> {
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
    throw new AppError(failureMessage, 500);
  }
  return seed.project.id;
}

/**
 * Workspaces left half-seeded because the purge after a failed seed failed
 * too. Their leftover Project would make every later setup a no-op, so the
 * next setup purges them first. Held in this process, like the lock.
 */
const pendingPurges = new Set<string>();

async function finishPendingPurge(workspaceId: string) {
  if (pendingPurges.has(workspaceId)) await purge(workspaceId);
}

/** Purges the Workspace's data, settling any purge left pending. */
async function purge(workspaceId: string) {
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
 * IDs, the fixture's visitor mapped onto `userId` (Personas keep their IDs),
 * and every timestamp and date shifted to look current at `now`.
 */
function buildAtlasSeed(userId: string, workspaceId: string, now: Date) {
  const fixture = createDemoData();
  const atlas = selectAtlas(fixture);
  const remap = createRemap(userId, now);
  const tasks = atlas.tasks.map((row) => remapTask(remap, row));

  return {
    workspaceName: fixture.workspaces[0].name,
    project: remapProject(remap, atlas.project, workspaceId),
    projectMembers: atlas.projectMembers.map((row) => remapProjectMember(remap, row)),
    sections: atlas.sections.map((row) => remapSection(remap, row)),
    parentTasks: tasks.filter((row) => row.parent_task_id === null),
    subtasks: tasks.filter((row) => row.parent_task_id !== null),
    taskAssignees: atlas.taskAssignees.map((row) => remapTaskAssignee(remap, row)),
    taskDependencies: atlas.taskDependencies.map((row) => remapDependency(remap, row)),
    taskHistory: atlas.taskHistory.map((row) => remapTaskHistory(remap, row)),
    assigneeEvents: atlas.assigneeEvents.map((row) => remapAssigneeEvent(remap, row)),
  };
}

/** The fixture's Atlas Project and the rows under it, unchanged. */
function selectAtlas(fixture: DemoData) {
  const atlasId = DEMO_PROJECT_IDS.atlas;
  const tasks = fixture.tasks.filter((row) => row.project_id === atlasId);
  const atlasTaskIds = new Set(tasks.map((row) => row.id));
  const inAtlas = (taskId: string | null) => taskId !== null && atlasTaskIds.has(taskId);

  return {
    project: fixture.projects.find((row) => row.id === atlasId)!,
    projectMembers: fixture.projectMembers.filter((row) => row.project_id === atlasId),
    sections: fixture.sections.filter((row) => row.project_id === atlasId),
    tasks,
    taskAssignees: fixture.taskAssignees.filter((row) => inAtlas(row.task_id)),
    taskDependencies: fixture.taskDependencies.filter(
      (row) => inAtlas(row.blocking_task_id) && inAtlas(row.blocked_task_id)
    ),
    taskHistory: fixture.taskHistory.filter((row) => inAtlas(row.task_id)),
    assigneeEvents: fixture.assigneeEvents.filter((row) => inAtlas(row.task_id)),
  };
}

// ---------------------------------------------------------------------------
// Remapping fixture rows

type Remap = ReturnType<typeof createRemap>;

/**
 * Maps fixture values onto seeded ones: each fixture ID to one fresh ID, the
 * fixture's visitor to `userId`, and each time forward by whole weeks.
 */
function createRemap(userId: string, now: Date) {
  const freshIds = new Map<string, string>();
  const id = (fixtureId: string) => {
    let fresh = freshIds.get(fixtureId);
    if (!fresh) {
      fresh = randomUUID();
      freshIds.set(fixtureId, fresh);
    }
    return fresh;
  };

  const offsetMs = Math.floor((now.getTime() - FIXTURE_ANCHOR.getTime()) / WEEK_MS) * WEEK_MS;
  const shift = (timestamp: string) => new Date(Date.parse(timestamp) + offsetMs).toISOString();

  return {
    id,
    optionalId: (fixtureId: string | null) => (fixtureId ? id(fixtureId) : null),
    user: (fixtureUserId: string | null) =>
      fixtureUserId === FIXTURE_VISITOR_ID ? userId : fixtureUserId,
    shift,
    optionalShift: (timestamp: string | null) => (timestamp ? shift(timestamp) : null),
  };
}

function remapProject(remap: Remap, row: Project, workspaceId: string) {
  return {
    ...row,
    id: remap.id(row.id),
    workspace_id: workspaceId,
    created_by: remap.user(row.created_by),
    created_at: remap.shift(row.created_at),
  };
}

function remapProjectMember(remap: Remap, row: ProjectMember) {
  return {
    ...row,
    id: remap.id(row.id),
    project_id: remap.optionalId(row.project_id),
    user_id: remap.user(row.user_id),
  };
}

function remapSection(remap: Remap, row: Section) {
  return {
    ...row,
    id: remap.id(row.id),
    project_id: remap.optionalId(row.project_id),
    created_at: remap.optionalShift(row.created_at),
  };
}

function remapTask(remap: Remap, row: Task) {
  return {
    ...row,
    id: remap.id(row.id),
    project_id: remap.optionalId(row.project_id),
    section_id: remap.optionalId(row.section_id),
    parent_task_id: remap.optionalId(row.parent_task_id),
    created_by: remap.user(row.created_by),
    updated_by: remap.user(row.updated_by)!,
    created_at: remap.shift(row.created_at),
    updated_at: remap.shift(row.updated_at),
    start_date: remap.optionalShift(row.start_date),
    due_date: remap.optionalShift(row.due_date),
  };
}

function remapTaskAssignee(remap: Remap, row: TaskAssignee) {
  return {
    ...row,
    id: remap.id(row.id),
    task_id: remap.optionalId(row.task_id),
    user_id: remap.user(row.user_id),
  };
}

function remapDependency(remap: Remap, row: TaskDep) {
  return {
    ...row,
    id: remap.id(row.id),
    blocking_task_id: remap.optionalId(row.blocking_task_id),
    blocked_task_id: remap.optionalId(row.blocked_task_id),
    created_at: remap.optionalShift(row.created_at),
  };
}

function remapTaskHistory(remap: Remap, row: TaskHistory) {
  return {
    ...row,
    id: remap.id(row.id),
    task_id: remap.id(row.task_id),
    user_id: remap.user(row.user_id),
    actor_id: remap.user(row.actor_id),
    created_at: remap.shift(row.created_at),
  };
}

function remapAssigneeEvent(remap: Remap, row: AssigneeEvent) {
  return {
    ...row,
    id: remap.id(row.id),
    task_id: remap.optionalId(row.task_id),
    project_id: remap.optionalId(row.project_id),
    user_id: remap.user(row.user_id),
    actor_id: remap.user(row.actor_id),
    from_value: remap.user(row.from_value),
    to_value: remap.user(row.to_value),
    created_at: remap.shift(row.created_at),
  };
}

// ---------------------------------------------------------------------------
// Writing the seed

/**
 * Writes in FK order, keeping every row's fixture position. Each round trip to
 * the database is slow, so writes that don't depend on each other run
 * together (each group waits for every write in it to finish, so a failure
 * never leaves a write in flight while the Workspace is purged). Project Members need the Personas' Workspace memberships
 * (`project_member_workspace_check`), and the history swap must follow the
 * assignee inserts, whose trigger writes history.
 */
async function writeSeed(workspaceId: string, seed: AtlasSeed) {
  await allSettledOrThrow([
    upsertPersonaMemberships(workspaceId),
    check(supabase.from("workspace").update({ name: seed.workspaceName }).eq("id", workspaceId)),
    check(supabase.from("project").insert(seed.project)),
  ]);
  await allSettledOrThrow([
    check(supabase.from("project_members").insert(seed.projectMembers)),
    check(supabase.from("section").insert(seed.sections)),
  ]);
  await check(supabase.from("task").insert(seed.parentTasks));
  await check(supabase.from("task").insert(seed.subtasks));
  await allSettledOrThrow([
    check(supabase.from("task_assignees").insert(seed.taskAssignees)),
    check(supabase.from("task_dependencies").insert(seed.taskDependencies)),
  ]);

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
  await allSettledOrThrow([
    check(supabase.from("task_history").delete().in("task_id", taskIds)),
    check(supabase.from("assignee_event").delete().in("task_id", taskIds)),
  ]);
  await allSettledOrThrow([
    check(supabase.from("task_history").insert(seed.taskHistory)),
    check(supabase.from("assignee_event").insert(seed.assigneeEvents)),
  ]);
}

/**
 * The steps that write to the database, behind an object so tests can inject
 * failures. Not part of the module's interface; production code never swaps them.
 */
export const seedSteps = { writeSeed, purgeWorkspaceData, buildAtlasSeed };

/** Like `Promise.all`, but rejects only once every write has settled. */
async function allSettledOrThrow(writes: Promise<void>[]) {
  const results = await Promise.allSettled(writes);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
}

async function check(query: PromiseLike<{ error: { message: string } | null }>) {
  const { error } = await query;
  if (error) throw new AppError(error.message, 500);
}
