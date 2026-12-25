import { randomUUID } from "node:crypto";
import { afterEach, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { computeBaselines, INSIGHT_CACHE_MINUTES } from "../src/services/insightsService";
import type { StatusType, Task } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendAs, sendJson } from "./support/http";
import { createProject, createTaskIn, deleteTask } from "./support/projects";
import { runSql } from "./support/sql";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

// §5.9 (Q7, C10; DM-11) and IC-7: reading a Project's Insights recomputes them
// when none are stored, the newest is INSIGHT_CACHE_MINUTES (15) minutes old or
// more, or a Task in the Project has changed since they were computed.
//
// The Project built below always yields one Waiting Insight: three Tasks are
// Blocked once and the Idle Task is Blocked twice, so its count of idle
// periods is above the rest of the Project regardless of how many hours pass.

interface Insight {
  id: string;
  insight_type: string;
  entity_id: string;
  entity_status: StatusType | null;
  tasks_held_up: number | null;
  score: number;
  metrics: Record<string, unknown>;
  narrative: string;
  computed_at: string;
}

/** Moves `task` through `statuses` in order, returning the updated Task. */
async function setStatuses(
  api: TestApi,
  user: TestUser,
  task: Task,
  statuses: StatusType[]
): Promise<Task> {
  for (const status of statuses) {
    task = await json(
      await api.requestAs(
        user,
        `/api/tasks/${task.id}/status`,
        sendJson("PATCH", { status, expectedUpdatedAt: task.updated_at })
      ),
      200
    );
  }
  return task;
}

/** A Project in `owner`'s Workspace whose Idle Task stands out with a Waiting Insight. */
async function createProjectWithIdleTask(api: TestApi, owner: TestUser) {
  const project = await createProject(api, owner, "Insights project");
  const createTask = (title: string) => createTaskIn(api, owner, project, title);

  for (const title of ["Blocked once A", "Blocked once B", "Blocked once C"]) {
    await setStatuses(api, owner, await createTask(title), ["blocked"]);
  }
  const idleTask = await setStatuses(api, owner, await createTask("Idle Task"), [
    "blocked",
    "to_do",
    "blocked",
  ]);

  return { ...project, idleTask };
}

async function readInsights(api: TestApi, user: TestUser, projectId: string): Promise<Insight[]> {
  return json(await api.requestAs(user, `/api/insights/projects/${projectId}`), 200);
}

/** The `created_at` each backdated `task_history` row had, by row ID, until `afterEach` restores it. */
const originalHistoryTimes = new Map<string, string>();

/**
 * Sets `created_at = <setSql>` on the `task_history` rows matching `whereSql`,
 * and remembers their original `created_at`. Registered users' Task changes are
 * sealed into the global Audit Chain, and each link's hash covers its history
 * row's `created_at`, so a changed one breaks the chain for every later check.
 * `afterEach` puts the originals back.
 */
function backdateHistory(setSql: string, whereSql: string) {
  const { output } = runSql(`select id, created_at::text from task_history where ${whereSql}`);
  for (const line of output.split("\n").filter(Boolean)) {
    const [id, createdAt] = line.split("|");
    if (!originalHistoryTimes.has(id)) originalHistoryTimes.set(id, createdAt);
  }
  runSql(`update task_history set created_at = ${setSql} where ${whereSql}`);
}

afterEach(() => {
  if (originalHistoryTimes.size === 0) return;
  const values = [...originalHistoryTimes].map(([id, createdAt]) => `('${id}', '${createdAt}')`).join(", ");
  originalHistoryTimes.clear();
  runSql(`
    update task_history h set created_at = v.created_at::timestamptz
      from (values ${values}) as v(id, created_at)
      where h.id = v.id::uuid
  `);
});

/**
 * Makes the Project's stored Insights look `minutes` old, with its `task_history`
 * and `assignee_event` rows older still. This stands for "computed a
 * while ago, nothing changed since" without waiting, and keeps the tests
 * independent of any gap between the database's clock and this process's.
 */
function ageInsights(projectId: string, minutes: number) {
  backdateHistory("created_at - interval '1 hour'", `task_snapshot->>'project_id' = '${projectId}'`);
  runSql(`
    update assignee_event set created_at = created_at - interval '1 hour'
      where project_id = '${projectId}';
    update project_insights set computed_at = now() - interval '${minutes} minutes'
      where project_id = '${projectId}';
  `);
}

/** Computes the Project's Insights, then ages them to one minute old. */
async function readAgedInsights(api: TestApi, user: TestUser, projectId: string): Promise<Insight[]> {
  await readInsights(api, user, projectId);
  ageInsights(projectId, 1);
  return readInsights(api, user, projectId);
}

function assertRecomputed(after: Insight[], before: Insight[]) {
  assert.ok(after.length > 0);
  assert.ok(
    Date.parse(after[0].computed_at) > Date.parse(before[0].computed_at),
    `not recomputed: ${after[0].computed_at} is not after ${before[0].computed_at}`
  );
}

/** Makes `user` a Member of the Workspace and of the Project, with `role`. */
async function addProjectMember(
  api: TestApi,
  owner: TestUser,
  { workspaceId, projectId }: { workspaceId: string; projectId: string },
  user: TestUser,
  role: "editor" | "viewer"
) {
  // No API adds Workspace Members yet (Invitations will), so add the Member directly.
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: user.id, role });
  assert.ifError(error);
  await sendAs(api, owner, "POST", `/api/projects/${projectId}/members`, { memberUserId: user.id, role }, 201);
}

/** Assigns `assigneeId` to `task`; the reply holds the Task's new `updatedAt`. */
async function addAssignee(api: TestApi, user: TestUser, task: Task, assigneeId: string) {
  return sendAs(
    api,
    user,
    "POST",
    `/api/tasks/${task.id}/assignees`,
    { assigneeId, expectedUpdatedAt: task.updated_at },
    201
  );
}

function waitingInsightFor(insights: Insight[], taskId: string): Insight {
  const insight = insights.find(
    (row) => row.insight_type === "waiting" && row.entity_id === taskId
  );
  assert.ok(insight, `no Waiting Insight for ${taskId} in ${JSON.stringify(insights)}`);
  return insight;
}

test("reading a Project with no stored Insights computes them", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);

  const insights = await readInsights(api, owner, projectId);

  assert.match(waitingInsightFor(insights, idleTask.id).narrative, /Idle Task/);
  const { data: stored, error } = await adminClient()
    .from("project_insights")
    .select("id")
    .eq("project_id", projectId);
  assert.ifError(error);
  assert.deepEqual(
    stored!.map((row) => row.id).sort(),
    insights.map((row) => row.id).sort()
  );
});

test("reading a Project's first Insights several times at once computes and stores them once", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId } = await createProjectWithIdleTask(api, owner);

  const reads = await Promise.all(
    Array.from({ length: 4 }, () => readInsights(api, owner, projectId))
  );

  const ids = (insights: { id: string }[]) => insights.map((insight) => insight.id).sort();
  assert.ok(reads[0].length > 0);
  for (const read of reads) assert.deepEqual(ids(read), ids(reads[0]));
  const { data: stored, error } = await adminClient()
    .from("project_insights")
    .select("id")
    .eq("project_id", projectId);
  assert.ifError(error);
  assert.deepEqual(ids(stored!), ids(reads[0]));
});

test("a Baseline is each measure's median over the compared rows, not the mean", () => {
  const compared = (concurrentInProgress: number, tasksStarted: number) => ({
    method: "iqr" as const,
    metrics: { userId: "someone", concurrentInProgress, tasksStarted },
  });
  const notCompared = { method: null, metrics: { userId: "idler", concurrentInProgress: 0, tasksStarted: 0 } };

  const baselines = computeBaselines([compared(3, 9), compared(1, 2), notCompared, compared(40, 4), compared(2, 3)]);

  // In order: 1, 2, 3, 40 and 2, 3, 4, 9.
  assert.deepEqual(baselines, { concurrentInProgress: 2.5, tasksStarted: 3.5 });
});

// IC-4, IC-5: the Baseline is the median over the rows detection compared.
test("a stored Insight records its method, sample size and a Baseline for each of its measures", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProjectWithIdleTask(api, owner);
  // Never Idle, so not compared: counting them would make the typical number of idle periods 0.
  for (let i = 0; i < 5; i++) {
    await createTaskIn(api, owner, project, `Never Idle ${i}`);
  }

  const insights = await readInsights(api, owner, project.projectId);
  const { metrics } = waitingInsightFor(insights, project.idleTask.id);

  assert.equal(metrics.method, "iqr");
  assert.equal(metrics.sampleSize, 4);
  const baselines = metrics.baselines as Record<string, number>;
  assert.deepEqual(Object.keys(baselines).sort(), ["currentIdleHours", "idleHours", "idleSegmentCount"]);
  // Idle periods are 1, 1, 1 and 2: the median is 1, where the mean would be 1.25.
  assert.equal(baselines.idleSegmentCount, 1);
});

test("changing a Task's Status recomputes the Insights on the next read", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  const stored = await readAgedInsights(api, owner, projectId);
  assert.match(waitingInsightFor(stored, idleTask.id).narrative, /2 idle periods/);

  await setStatuses(api, owner, idleTask, ["to_do", "blocked"]);

  const recomputed = await readInsights(api, owner, projectId);
  assertRecomputed(recomputed, stored);
  assert.match(waitingInsightFor(recomputed, idleTask.id).narrative, /3 idle periods/);
});

// IC-11: a Task Insight outlives its Task being Done, and says which Status the
// Task is in so the card can mark it.
test("a Task's Insight stays after it is Done, and reports its Status when Done and when reopened", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  const before = await readAgedInsights(api, owner, projectId);
  assert.equal(waitingInsightFor(before, idleTask.id).entity_status, "blocked");

  const done = await setStatuses(api, owner, idleTask, ["done"]);

  const afterDone = await readInsights(api, owner, projectId);
  assert.equal(waitingInsightFor(afterDone, idleTask.id).entity_status, "done");

  await setStatuses(api, owner, done, ["to_do"]);

  const reopened = await readInsights(api, owner, projectId);
  assert.equal(waitingInsightFor(reopened, idleTask.id).entity_status, "to_do");
});

/**
 * A Project whose only Insight is a Handoff Insight: three Tasks have one Handoff
 * and `handedOffTask` has two. Every Unassigned Gap is set to the same length, so
 * only the count of Handoffs can stand out. No Task is ever idle or in progress.
 */
async function createProjectWithHandedOffTask(api: TestApi, owner: TestUser) {
  const project = await createProject(api, owner, "Handoff project");

  async function createHandedOffTask(title: string, handoffs: number): Promise<Task> {
    const task = await createTaskIn(api, owner, project, title);
    const assigneePath = `/api/tasks/${task.id}/assignees/${owner.id}`;
    let { updatedAt } = await addAssignee(api, owner, task, owner.id);
    for (let i = 0; i < handoffs; i++) {
      const removed = await sendAs(api, owner, "DELETE", assigneePath, { expectedUpdatedAt: updatedAt }, 200);
      ({ updatedAt } = await addAssignee(api, owner, { ...task, updated_at: removed.updatedAt }, owner.id));
    }
    return { ...task, updated_at: updatedAt };
  }

  for (const title of ["Handed off once A", "Handed off once B", "Handed off once C"]) {
    await createHandedOffTask(title, 1);
  }
  const handedOffTask = await createHandedOffTask("Handed off twice", 2);

  // Each Task's assignee events, ten minutes apart from noon on a past Monday.
  runSql(`
    update assignee_event set created_at = timestamptz '2026-01-05 12:00Z' + ordered.n * interval '10 minutes'
      from (select id, row_number() over (partition by task_id order by created_at) as n
              from assignee_event where project_id = '${project.projectId}') as ordered
      where assignee_event.id = ordered.id;
  `);

  return { projectId: project.projectId, handedOffTask };
}

// IC-11: a Done Task's Insight is marked, not removed, so the count is unchanged.
test("a Handoff Insight reports its Task's Status, and the Insight count stays when Done and reopened", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, handedOffTask } = await createProjectWithHandedOffTask(api, owner);
  const describeInsights = (insights: Insight[]) =>
    insights.map((row) => [row.insight_type, row.entity_id, row.entity_status]);
  const before = await readAgedInsights(api, owner, projectId);
  assert.deepEqual(describeInsights(before), [["handoff", handedOffTask.id, "to_do"]]);

  const done = await setStatuses(api, owner, handedOffTask, ["done"]);

  const afterDone = await readInsights(api, owner, projectId);
  assertRecomputed(afterDone, before);
  assert.deepEqual(describeInsights(afterDone), [["handoff", handedOffTask.id, "done"]]);

  await setStatuses(api, owner, done, ["to_do"]);

  const reopened = await readInsights(api, owner, projectId);
  assertRecomputed(reopened, afterDone);
  assert.deepEqual(describeInsights(reopened), [["handoff", handedOffTask.id, "to_do"]]);
});

/** Makes `dependentTask` depend on `blockingTask`. */
async function addDependency(api: TestApi, user: TestUser, blockingTask: Task, dependentTask: Task) {
  await sendAs(
    api,
    user,
    "POST",
    "/api/dependencies",
    { blockingTaskId: blockingTask.id, blockedTaskId: dependentTask.id },
    201
  );
}

// IC-6: Dependencies aren't Task History, so the count is worked out on each read
// rather than stored with the Insight.
test("a Task Insight says how many unfinished Tasks its Task holds up, directly or down a chain", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProjectWithIdleTask(api, owner);
  const { projectId, idleTask } = project;
  const stored = await readInsights(api, owner, projectId);
  assert.equal(waitingInsightFor(stored, idleTask.id).tasks_held_up, 0);

  // A Blocking Task of its own doesn't make the Task hold anything up.
  await addDependency(api, owner, await createTaskIn(api, owner, project, "Upstream"), idleTask);
  assert.equal(waitingInsightFor(await readInsights(api, owner, projectId), idleTask.id).tasks_held_up, 0);

  const direct = await createTaskIn(api, owner, project, "Direct");
  const indirect = await createTaskIn(api, owner, project, "Indirect");
  const finished = await setStatuses(api, owner, await createTaskIn(api, owner, project, "Finished"), ["done"]);
  await addDependency(api, owner, idleTask, direct);
  await addDependency(api, owner, direct, indirect);
  await addDependency(api, owner, idleTask, finished);

  const insights = await readInsights(api, owner, projectId);
  assert.equal(waitingInsightFor(insights, idleTask.id).tasks_held_up, 2);
});

// IC-6: the count follows every chain, including past a Done Task.
test("a Task reachable through two chains is counted once, and still counts when the Tasks between are Done", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProjectWithIdleTask(api, owner);
  const { projectId, idleTask } = project;
  const heldUp = async () =>
    waitingInsightFor(await readInsights(api, owner, projectId), idleTask.id).tasks_held_up;

  const left = await createTaskIn(api, owner, project, "Left");
  const right = await createTaskIn(api, owner, project, "Right");
  const join = await createTaskIn(api, owner, project, "Join");
  for (const between of [left, right]) {
    await addDependency(api, owner, idleTask, between);
    await addDependency(api, owner, between, join);
  }
  assert.equal(await heldUp(), 3);

  await setStatuses(api, owner, left, ["done"]);
  await setStatuses(api, owner, right, ["done"]);

  assert.equal(await heldUp(), 1);
});

/**
 * A Project with two Waiting Insights: eight Tasks are Blocked once, so both the
 * Task Blocked twice and the one Blocked four times stand out, the latter more.
 */
async function createProjectWithTwoIdleTasks(api: TestApi, owner: TestUser) {
  const project = await createProject(api, owner, "Order project");
  const blockedTimes = async (title: string, times: number) =>
    setStatuses(
      api,
      owner,
      await createTaskIn(api, owner, project, title),
      Array.from({ length: times }, () => ["to_do", "blocked"] as const).flat()
    );

  for (let i = 0; i < 8; i++) await blockedTimes(`Once ${i}`, 1);
  const twice = await blockedTimes("Twice", 2);
  const fourTimes = await blockedTimes("Four times", 4);

  return { ...project, twice, fourTimes };
}

// IC-6: "what to fix first" comes before "most unusual"; a Done Task holds up
// nothing and its Insight comes last.
test("Insights list the Task holding up the most first, and a Done Task's Insight last", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProjectWithTwoIdleTasks(api, owner);
  const { projectId, twice, fourTimes } = project;
  // Waiting Insights only: these edits can also make a Status Interval stand out.
  const listed = async () =>
    (await readInsights(api, owner, projectId))
      .filter((row) => row.insight_type === "waiting")
      .map((row) => [row.entity_id, row.tasks_held_up]);
  assert.deepEqual(await listed(), [[fourTimes.id, 0], [twice.id, 0]]);

  await addDependency(api, owner, twice, await createTaskIn(api, owner, project, "Dependent"));

  assert.deepEqual(await listed(), [[twice.id, 1], [fourTimes.id, 0]]);

  await setStatuses(api, owner, twice, ["done"]);

  assert.deepEqual(await listed(), [[fourTimes.id, 0], [twice.id, 0]]);
});

test("adding or removing an Assignee recomputes the Insights on the next read", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  const beforeAdding = await readAgedInsights(api, owner, projectId);

  const { updatedAt } = await addAssignee(api, owner, idleTask, owner.id);

  assertRecomputed(await readInsights(api, owner, projectId), beforeAdding);
  const beforeRemoving = await readAgedInsights(api, owner, projectId);

  const assigneePath = `/api/tasks/${idleTask.id}/assignees/${owner.id}`;
  await sendAs(api, owner, "DELETE", assigneePath, { expectedUpdatedAt: updatedAt }, 200);

  assertRecomputed(await readInsights(api, owner, projectId), beforeRemoving);
});

// Removing a Project Member unassigns them without editing their Tasks, so only
// `assignee_event` records it.
test("unassigning someone by removing them from the Project recomputes the Insights", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const teammate = await createRegisteredUser();
  const project = await createProjectWithIdleTask(api, owner);
  const { projectId, idleTask } = project;
  await addProjectMember(api, owner, project, teammate, "editor");
  await addAssignee(api, owner, idleTask, teammate.id);
  const stored = await readAgedInsights(api, owner, projectId);

  await json(
    await api.requestAs(owner, `/api/projects/${projectId}/members/${teammate.id}`, { method: "DELETE" }),
    204
  );

  assertRecomputed(await readInsights(api, owner, projectId), stored);
});

test("deleting a Task drops its Insight on the next read", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  const stored = await readAgedInsights(api, owner, projectId);
  waitingInsightFor(stored, idleTask.id);

  await json(await deleteTask(api, owner, idleTask), 204);

  const recomputed = await readInsights(api, owner, projectId);
  assert.ok(!recomputed.some((insight) => insight.entity_id === idleTask.id), JSON.stringify(recomputed));
});

test(`with no Task changes, Insights under ${INSIGHT_CACHE_MINUTES} minutes old are returned as stored`, async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId } = await createProjectWithIdleTask(api, owner);
  await readInsights(api, owner, projectId);
  ageInsights(projectId, INSIGHT_CACHE_MINUTES - 1);

  const first = await readInsights(api, owner, projectId);
  const second = await readInsights(api, owner, projectId);

  assert.ok(first.length > 0);
  assert.ok(Date.now() - Date.parse(first[0].computed_at) > (INSIGHT_CACHE_MINUTES - 2) * 60 * 1000);
  assert.deepEqual(second, first);
});

test(`Insights ${INSIGHT_CACHE_MINUTES} minutes old are recomputed even with no Task changes`, async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId } = await createProjectWithIdleTask(api, owner);
  await readInsights(api, owner, projectId);
  ageInsights(projectId, INSIGHT_CACHE_MINUTES);
  const expiredAt = Date.now() - INSIGHT_CACHE_MINUTES * 60 * 1000;

  const recomputed = await readInsights(api, owner, projectId);

  assert.ok(recomputed.length > 0);
  assert.ok(Date.parse(recomputed[0].computed_at) > expiredAt + 60 * 1000);
});

test("a Task change in another Project does not recompute the Insights", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId } = await createProjectWithIdleTask(api, owner);
  const other = await createProject(api, owner, "Other project");
  const stored = await readAgedInsights(api, owner, projectId);

  const otherTask = await createTaskIn(api, owner, other, "Other Task");
  await addAssignee(api, owner, otherTask, owner.id);

  assert.deepEqual(await readInsights(api, owner, projectId), stored);
});

test("computing Insights on demand replaces ones that have not expired", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  const stored = await readInsights(api, owner, projectId);

  const computed: Insight[] = await json(
    await api.requestAs(owner, `/api/insights/projects/${projectId}/compute`, { method: "POST" }),
    200
  );

  const insight = waitingInsightFor(computed, idleTask.id);
  assert.ok(Date.parse(insight.computed_at) > Date.parse(stored[0].computed_at));
  assert.deepEqual(await readInsights(api, owner, projectId), computed);
});

test("a Viewer of the Project can read its Insights", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const viewer = await createRegisteredUser();
  const { workspaceId, projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  await addProjectMember(api, owner, { workspaceId, projectId }, viewer, "viewer");

  const insights = await readInsights(api, viewer, projectId);

  waitingInsightFor(insights, idleTask.id);
});

/**
 * Makes every `new Date()` read a second later than the one before, starting on a
 * coming Wednesday at noon UTC, so that time visibly passes inside working hours.
 */
function useTickingClock(t: TestContext) {
  const RealDate = Date;
  const start = new RealDate();
  start.setUTCDate(start.getUTCDate() + (((3 - start.getUTCDay() + 7) % 7) || 7));
  start.setUTCHours(12, 0, 0, 0);
  let reads = 0;

  globalThis.Date = class extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(start.getTime() + 1000 * reads++);
      else super(...(args as [string]));
    }
  } as DateConstructor;
  t.after(() => {
    globalThis.Date = RealDate;
  });
}

// IC-10: one compute measures every open duration up to the same moment.
test("Tasks that became Blocked at the same moment are measured the same", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Same moment project");
  // Enough Tasks with little Idle Time that the two long-Blocked ones stand out.
  for (let i = 0; i < 8; i++) {
    await setStatuses(api, owner, await createTaskIn(api, owner, project, `Briefly ${i}`), ["blocked", "to_do"]);
  }
  const blocked: Task[] = [];
  for (const title of ["Stuck A", "Stuck B"]) {
    blocked.push(await setStatuses(api, owner, await createTaskIn(api, owner, project, title), ["blocked"]));
  }
  const ids = blocked.map((task) => `'${task.id}'`).join(", ");
  backdateHistory("now() - interval '14 days'", `task_id in (${ids}) and task_snapshot->>'status' = 'blocked'`);
  backdateHistory("now() - interval '15 days'", `task_id in (${ids}) and task_snapshot->>'status' <> 'blocked'`);

  useTickingClock(t);
  const insights = await readInsights(api, owner, project.projectId);

  const [a, b] = blocked.map((task) => waitingInsightFor(insights, task.id).metrics.currentIdleHours);
  assert.equal(a, b);
});
