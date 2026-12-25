import { test } from "node:test";
import assert from "node:assert/strict";
import { createDemoData } from "../src/demo/demoData";
import { resetDemoWorkspace, seedDemoWorkspace, seedSteps } from "../src/services/demoSeedService";
import { AppError } from "../src/lib/errors";
import {
  ISOLATION_FOREST_MIN_SAMPLES,
  ISOLATION_FOREST_THRESHOLD,
  type AnomalyType,
} from "../src/services/anomalyDetectionService";
import type { ProjectInsight, StatusType, Task } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { JORDAN, LINA, MATEO, NOAH, PRIYA, setUpDemo, type DemoSetup } from "./support/demo";
import { createProject, listTasks } from "./support/projects";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";

// §5.3, §5.4 (DM-5–7, DM-9–13): Try the demo sets up the Demo Visitor's
// Workspace with the fixture's Atlas Mobile Launch Project.

/** Atlas's Tasks in the fixture, Subtasks included. */
const ATLAS_TASK_COUNT = 36;
/** Atlas's Subtasks in the fixture. */
const ATLAS_SUBTASK_COUNT = 10;
/** Atlas's Dependencies in the fixture. */
const ATLAS_DEPENDENCY_COUNT = 6;
/** Atlas's Sections in the fixture. */
const ATLAS_SECTION_COUNT = 3;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

async function listProjects(api: TestApi, user: TestUser, workspaceId: string) {
  return json(await api.requestAs(user, `/api/projects/workspace/${workspaceId}`), 200);
}

function rolesByUser(members: { user_id: string; role: string }[]): Record<string, string> {
  return Object.fromEntries(members.map((member) => [member.user_id, member.role]));
}

function sortedTimes(rows: { created_at: string }[]): string[] {
  return rows.map((row) => row.created_at).sort((a, b) => Date.parse(a) - Date.parse(b));
}

test("setup seeds Atlas Mobile Launch into the Demo Visitor's Workspace and returns its IDs", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const [workspace] = await json(await api.requestAs(demoVisitor, "/api/workspaces"), 200);

  const setup = await setUpDemo(api, demoVisitor);

  assert.equal(setup.workspaceId, workspace.id);
  const projects = await listProjects(api, demoVisitor, workspace.id);
  assert.deepEqual(
    projects.map((project: { id: string; name: string }) => [project.id, project.name]),
    [[setup.projectId, "Atlas Mobile Launch"]]
  );
});

test("a second setup is a no-op that returns the same IDs", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const first = await setUpDemo(api, demoVisitor);

  const second = await setUpDemo(api, demoVisitor);

  assert.deepEqual(second, first);
  assert.equal((await listProjects(api, demoVisitor, first.workspaceId)).length, 1);
  assert.equal((await listTasks(api, demoVisitor, first.projectId!)).length, ATLAS_TASK_COUNT);
});

test("concurrent setup calls seed the Workspace exactly once", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const [first, second] = await Promise.all([
    setUpDemo(api, demoVisitor),
    setUpDemo(api, demoVisitor),
  ]);

  assert.deepEqual(second, first);
  assert.equal((await listProjects(api, demoVisitor, first.workspaceId)).length, 1);
  assert.equal((await listTasks(api, demoVisitor, first.projectId!)).length, ATLAS_TASK_COUNT);
});

test("setup seeds only Atlas's Sections, Tasks and Dependencies, with the visitor's My Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);

  const sections = await json(await api.requestAs(demoVisitor, `/api/projects/${projectId}/sections`), 200);
  assert.deepEqual(
    sections.map((section: { name: string }) => section.name),
    ["Research & Design", "Build & Test", "Launch Readiness"]
  );

  const tasks = await listTasks(api, demoVisitor, projectId!);
  assert.equal(tasks.length, ATLAS_TASK_COUNT);
  assert.ok(tasks.some((task) => task.title === "Resolve payment-service integration"));
  assert.equal(tasks.filter((task) => task.parent_task_id !== null).length, ATLAS_SUBTASK_COUNT);

  const dependencyIds = new Set<string>();
  for (const task of tasks) {
    const details = await json(
      await api.requestAs(demoVisitor, `/api/dependencies/task/${task.id}/details`),
      200
    );
    for (const dependency of details) dependencyIds.add(dependency.id);
  }
  assert.equal(dependencyIds.size, ATLAS_DEPENDENCY_COUNT);

  const myTasks = await json(await api.requestAs(demoVisitor, "/api/tasks/my"), 200);
  assert.ok(myTasks.length > 0);
  assert.ok(myTasks.every((task: Task) => task.project_id === projectId));
  assert.ok(myTasks.some((task: Task) => task.title === "Prepare App Store submission"));
  assert.ok(myTasks.some((task: Task) => task.title === "Plan the staged rollout"));
});

test("each Atlas Section lists its own top-level Tasks, in the launch story's order", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);

  const sections = await json(await api.requestAs(demoVisitor, `/api/projects/${projectId}/sections`), 200);
  const tasks = await listTasks(api, demoVisitor, projectId!);
  const topLevelTitles = (sectionId: string) =>
    tasks
      .filter((task) => task.section_id === sectionId && task.parent_task_id === null)
      .sort((a, b) => a.position! - b.position!)
      .map((task) => task.title);
  const titlesByName = Object.fromEntries(
    sections.map((section: { id: string; name: string }) => [section.name, topLevelTitles(section.id)])
  );
  assert.deepEqual(titlesByName, {
    "Research & Design": [
      "Define launch scope",
      "Interview pilot customers",
      "Audit competitor onboarding",
      "Size the launch markets",
      "Approve product requirements",
      "Design onboarding flow",
      "Build the mobile design kit",
      "Write onboarding microcopy",
      "Design the paywall screens",
      "Usability-test the onboarding prototype",
    ],
    "Build & Test": [
      "Finalize API contract",
      "Resolve payment-service integration",
      "Implement mobile onboarding",
      "Build release analytics",
      "Set up crash reporting",
      "Add offline caching to the home feed",
      "Conduct security review",
      "Create QA test plan",
      "Run regression suite",
    ],
    "Launch Readiness": [
      "Recruit beta testers",
      "Write push notification copy",
      "Design App Store screenshots",
      "Write launch communications",
      "Brief the support team",
      "Plan the staged rollout",
      "Prepare App Store submission",
    ],
  });
});

test("every seeded Subtask sits in its parent Task's Section", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);

  const tasks = await listTasks(api, demoVisitor, projectId!);
  const taskById = new Map(tasks.map((task) => [task.id, task]));
  const subtasks = tasks.filter((task) => task.parent_task_id !== null);
  assert.ok(subtasks.length > 0);
  for (const subtask of subtasks) {
    const parent = taskById.get(subtask.parent_task_id!);
    assert.ok(parent, `parent Task ${subtask.parent_task_id} of ${subtask.title} is missing`);
    assert.equal(subtask.section_id, parent.section_id, `Section of ${subtask.title}`);
  }
});

test("setup renames the Workspace to the fixture's Workspace name", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { workspaceId } = await setUpDemo(api, demoVisitor);

  const workspace = await json(await api.requestAs(demoVisitor, `/api/workspaces/${workspaceId}`), 200);
  assert.equal(workspace.name, "Northstar Product Studio");
});

test("seeded dates are shifted by whole weeks so history is in the past and Health looks current", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);
  const now = Date.now();

  const fixture = createDemoData();
  const fixtureTaskByTitle = new Map(fixture.tasks.map((task) => [task.title, task]));
  const offsets = new Set<number>();
  /** Records `seeded - authored` after checking `seeded` is in the past. */
  const recordShift = (seeded: string, authored: string) => {
    assert.ok(Date.parse(seeded) <= now, `${seeded} is in the future`);
    offsets.add(Date.parse(seeded) - Date.parse(authored));
  };

  const tasks = await listTasks(api, demoVisitor, projectId!);
  for (const task of tasks) {
    const authored = fixtureTaskByTitle.get(task.title)!;
    recordShift(task.created_at, authored.created_at);

    const history = await json(await api.requestAs(demoVisitor, `/api/history/tasks/${task.id}`), 200);
    const authoredHistory = fixture.taskHistory.filter((row) => row.task_id === authored.id);
    assert.equal(history.length, authoredHistory.length, `history of ${task.title}`);
    sortedTimes(history).forEach((seeded, i) => recordShift(seeded, sortedTimes(authoredHistory)[i]));

    const events = await json(
      await api.requestAs(demoVisitor, `/api/history/tasks/${task.id}/assignee-events`),
      200
    );
    const authoredEvents = fixture.assigneeEvents.filter((row) => row.task_id === authored.id);
    assert.equal(events.length, authoredEvents.length, `assignee events of ${task.title}`);
    sortedTimes(events).forEach((seeded, i) => recordShift(seeded, sortedTimes(authoredEvents)[i]));
  }

  // One shift for everything, by whole weeks, so weekdays and times of day are as authored.
  assert.equal(offsets.size, 1);
  const [offset] = offsets;
  assert.equal(offset % WEEK_MS, 0);
  // The latest fixture event lands within the week before setup.
  const latestEvent = Date.parse("2026-09-25T09:00:00Z") + offset;
  assert.ok(now - latestEvent < WEEK_MS);

  const openTasks = tasks.filter((task) => task.status !== "done" && task.due_date);
  assert.ok(openTasks.some((task) => Date.parse(task.due_date!) < now), "no Overdue Task");
  assert.ok(openTasks.some((task) => Date.parse(task.due_date!) > now), "no Task due in the future");

  const overview = await json(
    await api.requestAs(demoVisitor, `/api/metrics/projects/${projectId}/overview`),
    200
  );
  assert.ok(["healthy", "at_risk", "critical"].includes(overview.health.status), overview.health.status);
  assert.ok(overview.health.supportingMetrics.overdueCount > 0);
  assert.ok(overview.health.supportingMetrics.depCount > 0);
});

test("the payment Task starts on the day its history begins", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);

  const tasks = await listTasks(api, demoVisitor, projectId!);
  const payment = tasks.find((task) => task.title === "Resolve payment-service integration")!;
  const history = await json(await api.requestAs(demoVisitor, `/api/history/tasks/${payment.id}`), 200);
  const [firstEntryTime] = sortedTimes(history);
  assert.equal(
    new Date(payment.start_date!).toISOString().slice(0, 10),
    new Date(firstEntryTime).toISOString().slice(0, 10)
  );
});

test("seeding moves the fixture by the whole weeks between its anchor and now, rounded down", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const [workspace] = await json(await api.requestAs(demoVisitor, "/api/workspaces"), 200);
  // Sunday, 10 weeks, 2 days and 3 hours after the fixture's anchor (Fri 2026-09-25 09:00).
  const now = new Date("2026-12-06T12:00:00Z");

  const { projectId } = await seedDemoWorkspace(demoVisitor.id, workspace.id, now);

  const tasks = await listTasks(api, demoVisitor, projectId!);
  const apiContract = tasks.find((task) => task.title === "Finalize API contract")!;
  assert.equal(Date.parse(apiContract.created_at), Date.parse("2026-10-10T09:00:00Z"));
  assert.equal(Date.parse(apiContract.due_date!), Date.parse("2026-11-19T17:00:00Z"));
  const history = await json(
    await api.requestAs(demoVisitor, `/api/history/tasks/${apiContract.id}`),
    200
  );
  assert.deepEqual(
    sortedTimes(history).map((time) => new Date(time).toISOString()),
    [
      "2026-10-10T09:00:00.000Z",
      "2026-10-11T09:00:00.000Z",
      "2026-10-15T09:00:00.000Z",
      "2026-10-16T09:00:00.000Z",
      "2026-10-26T09:00:00.000Z",
      "2026-10-28T09:00:00.000Z",
      "2026-11-10T09:00:00.000Z",
      "2026-11-11T09:00:00.000Z",
      "2026-12-01T09:00:00.000Z",
    ]
  );
});

test("when seeding and the purge after it both fail, setup returns 500 and Retry seeds Atlas cleanly", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const [workspace] = await json(await api.requestAs(demoVisitor, "/api/workspaces"), 200);
  // Seeding fails after writing only the Project; the purge then fails too.
  const failingWrite = t.mock.method(seedSteps, "writeSeed", async (...[, seed]: Parameters<typeof seedSteps.writeSeed>) => {
    const { error } = await adminClient().from("project").insert(seed.project);
    assert.ifError(error);
    throw new Error("injected seed failure");
  });
  const failingPurge = t.mock.method(seedSteps, "purgeWorkspaceData", async () => {
    throw new AppError("injected purge failure", 500);
  });

  await assert.rejects(seedDemoWorkspace(demoVisitor.id, workspace.id, new Date()), {
    statusCode: 500,
  });
  failingWrite.mock.restore();
  failingPurge.mock.restore();

  const { projectId } = await setUpDemo(api, demoVisitor);
  assert.equal((await listProjects(api, demoVisitor, workspace.id)).length, 1);
  assert.equal((await listTasks(api, demoVisitor, projectId!)).length, ATLAS_TASK_COUNT);
});

test("setup stores no Insights; the first read computes them from the seeded history", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);

  const { count, error } = await adminClient()
    .from("project_insights")
    .select("id", { count: "exact", head: true })
    .eq("project_id", projectId);
  assert.ifError(error);
  assert.equal(count, 0);

  const insights = await readInsights(api, demoVisitor, projectId!);
  assert.ok(insights.length > 0);
});

/** The Project's Insights, as `GET /api/insights/projects/:id` returns them. */
async function readInsights(api: TestApi, user: TestUser, projectId: string): Promise<ProjectInsight[]> {
  return json(await api.requestAs(user, `/api/insights/projects/${projectId}`), 200);
}

/** Sets up the demo for a new Demo Visitor and reads Atlas's Insights. */
async function setUpDemoAndReadInsights(api: TestApi) {
  const demoVisitor = await createAnonymousUser();
  const { projectId } = await setUpDemo(api, demoVisitor);
  const insights = await readInsights(api, demoVisitor, projectId!);
  return { demoVisitor, projectId: projectId!, insights };
}

// IC-10. Ids differ between Demo Workspaces, so Insights are matched by what they're
// about. Scores are rounded because open Idle Time grows between the two reads.
test("two freshly seeded Demo Workspaces list the same Insights, with the same scores, in the same order", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const describeInsights = async () => {
    const { demoVisitor, projectId, insights } = await setUpDemoAndReadInsights(api);
    const tasks = await listTasks(api, demoVisitor, projectId);
    const titles = new Map(tasks.map((task) => [task.id, task.title]));
    return insights.map((insight) => {
      const subject =
        insight.entity_id === demoVisitor.id
          ? "Demo Visitor"
          : titles.get(insight.entity_id!) ?? insight.entity_id;
      return `${insight.insight_type} | ${subject} | ${insight.score!.toFixed(2)}`;
    });
  };

  assert.deepEqual(await describeInsights(), await describeInsights());
});

// Each compute stores new rows with new ids, so the order can't depend on them.
test("recalculating unchanged data keeps the Insights in the same order", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const { demoVisitor, projectId, insights } = await setUpDemoAndReadInsights(api);
  const order = (list: ProjectInsight[]) => list.map((insight) => `${insight.insight_type}:${insight.entity_id}`);

  const recomputed: ProjectInsight[] = await json(
    await api.requestAs(demoVisitor, `/api/insights/projects/${projectId}/compute`, { method: "POST" }),
    200
  );

  assert.deepEqual(order(recomputed), order(insights));
  assert.deepEqual(order(await readInsights(api, demoVisitor, projectId)), order(insights));
});

type ListedInsight = ProjectInsight & { entity_status: StatusType | null; tasks_held_up: number | null };

// IC-6: what to fix first. Atlas's Dependencies give a Demo Visitor a count to see.
test("the seeded Insights list Tasks holding up others first, then other Tasks, Members and Done Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const listed = (await setUpDemoAndReadInsights(api)).insights as ListedInsight[];

  const group = (insight: ListedInsight) => {
    if (insight.entity_status === "done") return 3;
    if (insight.insight_type === "focus") return 2;
    return insight.tasks_held_up! > 0 ? 0 : 1;
  };
  const groups = listed.map(group);
  assert.deepEqual(groups, [...groups].sort((a, b) => a - b));
  assert.equal(groups[0], 0, "no seeded Insight holds up a Task");

  for (const insight of listed) {
    if (insight.insight_type === "focus") assert.equal(insight.tasks_held_up, null);
    if (insight.entity_status === "done") assert.equal(insight.tasks_held_up, 0);
  }
  for (let i = 1; i < listed.length; i++) {
    const [above, below] = [listed[i - 1], listed[i]];
    if (group(above) !== group(below)) continue;
    const [aboveCount, belowCount] = [above.tasks_held_up ?? 0, below.tasks_held_up ?? 0];
    // More Tasks held up first; with the same count, the higher score.
    assert.ok(
      aboveCount > belowCount || (aboveCount === belowCount && above.score! >= below.score!),
      `${aboveCount} (${above.score}) listed above ${belowCount} (${below.score})`
    );
  }
});

// IC-11: Waiting and Handoff cards mark a Done Task, so each carries its Task's Status.
test("each seeded Task Insight reports its Task's Status; a Focus Insight reports none", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const { demoVisitor, projectId, insights } = await setUpDemoAndReadInsights(api);

  const tasks = await listTasks(api, demoVisitor, projectId);
  const statuses = new Map(tasks.map((task) => [task.id, task.status]));
  const kinds = new Set<string>();
  for (const insight of insights as (ProjectInsight & { entity_status: StatusType | null })[]) {
    kinds.add(insight.insight_type);
    const expected = insight.insight_type === "focus" ? null : statuses.get(insight.entity_id!);
    assert.equal(insight.entity_status, expected, `${insight.insight_type}:${insight.entity_id}`);
  }
  assert.deepEqual([...kinds].sort(), ["focus", "handoff", "waiting"]);
});

// These assert a margin, never an exact list (IC-2): results still change as time passes.
test("the seeded Project shows 8–12 Insights of every kind, always including the curated ones", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const { demoVisitor, projectId, insights } = await setUpDemoAndReadInsights(api);

  const tasks = await listTasks(api, demoVisitor, projectId);
  const taskId = (title: string) => tasks.find((task) => task.title === title)!.id;

  assert.ok(insights.length >= 8 && insights.length <= 12, `${insights.length} Insights`);
  const kinds: AnomalyType[] = ["waiting", "handoff", "focus"];
  for (const kind of kinds) {
    const count = insights.filter((insight) => insight.insight_type === kind).length;
    assert.ok(count >= 2, `${count} ${kind} Insights`);
  }

  const keys = new Set(insights.map((insight) => `${insight.insight_type}:${insight.entity_id}`));
  // The story: the payments work, the API contract and the regression suite have long or
  // repeated Idle Time; the payments and onboarding work had long Unassigned Gaps and
  // release analytics had several Handoffs; the Demo Visitor and Lina are spread thin.
  for (const expected of [
    `waiting:${taskId("Resolve payment-service integration")}`,
    `waiting:${taskId("Finalize API contract")}`,
    `waiting:${taskId("Run regression suite")}`,
    `handoff:${taskId("Resolve payment-service integration")}`,
    `handoff:${taskId("Implement mobile onboarding")}`,
    `handoff:${taskId("Design onboarding flow")}`,
    `handoff:${taskId("Build release analytics")}`,
    `focus:${demoVisitor.id}`,
    `focus:${LINA}`,
  ]) {
    assert.ok(keys.has(expected), `missing ${expected}`);
  }

  const flaggedTaskIds = new Set(
    insights.filter((insight) => insight.insight_type !== "focus").map((insight) => insight.entity_id!)
  );
  assert.ok(flaggedTaskIds.size >= 6, `${flaggedTaskIds.size} distinct Tasks`);

  const members = new Set(
    insights.filter((insight) => insight.insight_type === "focus").map((insight) => insight.entity_id!)
  );
  for (const id of flaggedTaskIds) {
    const assignees = await json(await api.requestAs(demoVisitor, `/api/tasks/${id}/assignees`), 200);
    for (const assignee of assignees) members.add(assignee.user_id);
  }
  assert.ok(members.size >= 3, `${members.size} distinct Members`);
});

test("enough seeded Tasks have Idle Time that Waiting Insights come from Isolation Forest", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const { demoVisitor, projectId, insights } = await setUpDemoAndReadInsights(api);

  const tasks = await listTasks(api, demoVisitor, projectId);
  let idleTaskCount = 0;
  for (const task of tasks) {
    const segments = await json(await api.requestAs(demoVisitor, `/api/history/tasks/${task.id}/segments`), 200);
    if (segments.some((segment: { status: string }) => segment.status === "waiting" || segment.status === "blocked")) {
      idleTaskCount++;
    }
  }
  assert.ok(idleTaskCount >= ISOLATION_FOREST_MIN_SAMPLES, `only ${idleTaskCount} Tasks have Idle Time`);

  const waiting = insights.filter((insight) => insight.insight_type === "waiting");
  assert.ok(waiting.length > 0);
  for (const insight of waiting) {
    assert.equal(insight.metrics?.method, "isolation_forest");
    assert.equal(insight.metrics?.threshold, ISOLATION_FOREST_THRESHOLD);
    assert.equal(insight.metrics?.sampleSize, idleTaskCount);
  }
});

test("every seeded Insight records its method, sample size and a Baseline for each of its measures", async (t) => {
  const api = await startApi();
  t.after(api.close);

  const { insights } = await setUpDemoAndReadInsights(api);

  const measures: Record<string, string[]> = {
    waiting: ["currentIdleHours", "idleHours", "idleSegmentCount"],
    handoff: ["averageGapHours", "handoffCount", "maxGapHours", "statusTransitionDelayHours"],
    focus: ["concurrentInProgress", "tasksStarted"],
  };
  for (const insight of insights) {
    const { method, sampleSize, baselines } = insight.metrics as {
      method: string;
      sampleSize: number;
      baselines: Record<string, number>;
    };
    assert.ok(method === "iqr" || method === "isolation_forest", `method ${method}`);
    assert.ok(sampleSize > 0, `sample size ${sampleSize}`);
    assert.deepEqual(Object.keys(baselines).sort(), measures[insight.insight_type]);
    assert.ok(Object.values(baselines).every((value) => typeof value === "number" && value >= 0));
  }
});

// Ticket 24 must leave Atlas's Health no worse than before it (90edafd): Healthy, score 81,
// 40% Progress, 12 Attention Items (4 Idle, 5 Overdue, 3 with an Open Dependency). The
// seed keeps the Overdue count at exactly 5 on every day (demoOverdue.test.ts), so this
// holds whenever the suite runs.
test("the seeded Project's Health is no worse than before ticket 24", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { projectId } = await setUpDemo(api, demoVisitor);

  const { health } = await json(
    await api.requestAs(demoVisitor, `/api/metrics/projects/${projectId}/overview`),
    200
  );
  assert.equal(health.status, "healthy", health.summary);
  assert.ok(health.score >= 81, `score ${health.score}`);
  assert.ok(health.supportingMetrics.completionRate >= 0.4, `completion ${health.supportingMetrics.completionRate}`);
  const { stalledCount, overdueCount, dependencyBlockedCount } = health.supportingMetrics;
  assert.ok(stalledCount <= 4, `${stalledCount} Idle`);
  assert.ok(overdueCount <= 5, `${overdueCount} Overdue`);
  assert.ok(dependencyBlockedCount <= 3, `${dependencyBlockedCount} with an Open Dependency`);
});

test("the five Personas are Workspace Members; the fifth can be added to Atlas and removed", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();

  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);

  const { data: workspaceMembers, error } = await adminClient()
    .from("workspace_members")
    .select("user_id, role")
    .eq("workspace_id", workspaceId);
  assert.ifError(error);
  assert.deepEqual(rolesByUser(workspaceMembers!), {
    [demoVisitor.id]: "admin",
    [PRIYA]: "admin",
    [MATEO]: "editor",
    [JORDAN]: "editor",
    [LINA]: "editor",
    [NOAH]: "viewer",
  });

  const listMembers = async () =>
    rolesByUser(await json(await api.requestAs(demoVisitor, `/api/projects/${projectId}/members`), 200));
  const atlasMembers = {
    [demoVisitor.id]: "admin",
    [PRIYA]: "editor",
    [MATEO]: "editor",
    [JORDAN]: "editor",
    [LINA]: "editor",
  };
  assert.deepEqual(await listMembers(), atlasMembers);

  await json(
    await api.requestAs(
      demoVisitor,
      `/api/projects/${projectId}/members`,
      sendJson("POST", { memberUserId: NOAH, role: "editor" })
    ),
    201
  );
  assert.deepEqual(await listMembers(), { ...atlasMembers, [NOAH]: "editor" });

  await json(
    await api.requestAs(demoVisitor, `/api/projects/${projectId}/members/${NOAH}`, { method: "DELETE" }),
    204
  );
  assert.deepEqual(await listMembers(), atlasMembers);
});

test("the Demo Visitor can change a Persona's Workspace Role", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId } = await setUpDemo(api, demoVisitor);

  await json(
    await api.requestAs(
      demoVisitor,
      `/api/workspaces/${workspaceId}/members/${NOAH}`,
      sendJson("PATCH", { role: "editor" })
    ),
    200
  );

  const members = await json(await api.requestAs(demoVisitor, `/api/workspaces/${workspaceId}/members`), 200);
  assert.equal(rolesByUser(members)[NOAH], "editor");
});

test("removing a Persona from the Demo Workspace removes them as Assignee from Atlas's Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);

  const assignedToPriya = async () => {
    // Personas are shared by every Demo Workspace, so look only at this Project's Tasks.
    const { data: tasks, error: taskError } = await adminClient().from("task").select("id").eq("project_id", projectId!);
    assert.ifError(taskError);
    const { data, error } = await adminClient()
      .from("task_assignees")
      .select("task_id")
      .eq("user_id", PRIYA)
      .in("task_id", tasks!.map((task) => task.id));
    assert.ifError(error);
    return data!;
  };
  assert.ok((await assignedToPriya()).length > 0, "the seed assigns Priya to some Tasks");

  await json(
    await api.requestAs(demoVisitor, `/api/workspaces/${workspaceId}/members/${PRIYA}`, { method: "DELETE" }),
    204
  );

  assert.deepEqual(await assignedToPriya(), []);
  const projectMembers = rolesByUser(await json(await api.requestAs(demoVisitor, `/api/projects/${projectId}/members`), 200));
  assert.equal(projectMembers[PRIYA], undefined);
});

test("after Atlas is deleted, setup does not re-create it", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);
  await json(await api.requestAs(demoVisitor, `/api/projects/${projectId}`, { method: "DELETE" }), 204);

  const setup = await setUpDemo(api, demoVisitor);

  assert.deepEqual(setup, { workspaceId, projectId: null });
  assert.deepEqual(await listProjects(api, demoVisitor, workspaceId), []);
});

test("after Atlas is deleted, setup returns the visitor's oldest remaining Project", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId, projectId } = await setUpDemo(api, demoVisitor);
  const first = await createProject(api, demoVisitor, "First own Project");
  await createProject(api, demoVisitor, "Second own Project");
  await json(await api.requestAs(demoVisitor, `/api/projects/${projectId}`, { method: "DELETE" }), 204);

  const setup = await setUpDemo(api, demoVisitor);

  assert.deepEqual(setup, { workspaceId, projectId: first.projectId });
});

test("a signed-up user cannot set up a Demo Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const registered = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(registered, "/api/workspaces"), 200);

  await json(await api.requestAs(registered, "/api/demo/workspace", { method: "POST" }), 403);

  assert.deepEqual(await listProjects(api, registered, workspace.id), []);
});

// §5.3, DM-16: Reset demo purges the Demo Workspace and seeds it again.

async function resetDemo(api: TestApi, demoVisitor: TestUser): Promise<DemoSetup> {
  return json(await api.requestAs(demoVisitor, "/api/demo/workspace/reset", { method: "POST" }), 200);
}

test("reset restores Atlas after it was deleted and returns its new IDs", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const setup = await setUpDemo(api, demoVisitor);
  await createProject(api, demoVisitor, "Own Project");
  await json(await api.requestAs(demoVisitor, `/api/projects/${setup.projectId}`, { method: "DELETE" }), 204);

  const reset = await resetDemo(api, demoVisitor);

  assert.equal(reset.workspaceId, setup.workspaceId);
  assert.notEqual(reset.projectId, setup.projectId);
  assert.deepEqual(
    (await listProjects(api, demoVisitor, setup.workspaceId)).map(
      (project: { id: string; name: string }) => [project.id, project.name]
    ),
    [[reset.projectId, "Atlas Mobile Launch"]]
  );
  assert.equal((await listTasks(api, demoVisitor, reset.projectId!)).length, ATLAS_TASK_COUNT);
  const sections = await json(
    await api.requestAs(demoVisitor, `/api/projects/${reset.projectId}/sections`),
    200
  );
  assert.equal(sections.length, ATLAS_SECTION_COUNT);
});

test("reset reverts the Personas' Workspace Roles and the Workspace name", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId } = await setUpDemo(api, demoVisitor);
  for (const persona of [PRIYA, MATEO]) {
    await json(
      await api.requestAs(
        demoVisitor,
        `/api/workspaces/${workspaceId}/members/${persona}`,
        sendJson("PATCH", { role: "viewer" })
      ),
      200
    );
  }
  await json(
    await api.requestAs(demoVisitor, `/api/workspaces/${workspaceId}`, sendJson("PATCH", { name: "Renamed" })),
    200
  );

  await resetDemo(api, demoVisitor);

  const workspace = await json(await api.requestAs(demoVisitor, `/api/workspaces/${workspaceId}`), 200);
  assert.equal(workspace.name, "Northstar Product Studio");
  const { data: workspaceMembers, error: readError } = await adminClient()
    .from("workspace_members")
    .select("user_id, role")
    .eq("workspace_id", workspaceId);
  assert.ifError(readError);
  assert.deepEqual(rolesByUser(workspaceMembers!), {
    [demoVisitor.id]: "admin",
    [PRIYA]: "admin",
    [MATEO]: "editor",
    [JORDAN]: "editor",
    [LINA]: "editor",
    [NOAH]: "viewer",
  });
});

test("when seeding fails during reset, the 500 says resetting failed", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { workspaceId } = await setUpDemo(api, demoVisitor);
  t.mock.method(seedSteps, "writeSeed", async () => {
    throw new Error("injected seed failure");
  });

  await assert.rejects(resetDemoWorkspace(demoVisitor.id, workspaceId, new Date()), {
    statusCode: 500,
    message: "Resetting the demo failed. Please try again.",
  });
});

test("a signed-up user cannot reset their Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const registered = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(registered, "/api/workspaces"), 200);
  const own = await createProject(api, registered, "Registered user's Project");

  await json(await api.requestAs(registered, "/api/demo/workspace/reset", { method: "POST" }), 403);

  assert.deepEqual(
    (await listProjects(api, registered, workspace.id)).map((project: { id: string }) => project.id),
    [own.projectId]
  );
});

test("resetting after the visitor's Task edits leaves the audit chain valid", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const { projectId } = await setUpDemo(api, demoVisitor);
  const [task] = await listTasks(api, demoVisitor, projectId!);
  await json(
    await api.requestAs(
      demoVisitor,
      `/api/tasks/${task.id}`,
      sendJson("PATCH", { title: "Edited by the visitor", expectedUpdatedAt: task.updated_at })
    ),
    200
  );

  await resetDemo(api, demoVisitor);

  const chain = await json(await api.requestAs(demoVisitor, "/api/history/audit"), 200);
  assert.equal(chain.valid, true, JSON.stringify(chain));
});
