import { readFileSync } from "node:fs";
import path from "node:path";
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { seedDemoWorkspace } from "../src/services/demoSeedService";
import { getTaskAssigneeEvents, getTaskStatusDuration } from "../src/services/historyService";
import { detectFocusAnomalies } from "../src/services/anomalyDetectionService";
import { computeProjectInsights } from "../src/services/insightsService";
import { extractProjectMetrics } from "../src/services/metricsExtractorService";
import { getProjectWorkflowMetrics } from "../src/services/workflowMetricsService";
import { calculateWorkingHours } from "../src/utils/workingTime";
import type { AnomalyType, ProjectInsight } from "../src/types/database";
import { startApi } from "./support/api";
import { json } from "./support/http";
import { listTasks } from "./support/projects";
import { adminClient, createAnonymousUser } from "./support/users";

// Ticket 16 (revision 2): every Insight figure on the landing page comes from
// the real Insight pipeline run on the seeded Atlas Mobile Launch Project.
// The landing page reads them from this snapshot; this test recomputes them.
//
// Seeding shifts the fixture by whole weeks (§5.4), so a Demo Workspace looks
// the same whichever week it is set up in, except for Idle Time that is still
// running: it grows through the week and drops back when the shift rolls over
// (Fridays 09:00 UTC). The snapshot therefore holds that Idle Time as its
// smallest value, right after the rollover, and the page shows it as a floor.

const SNAPSHOT_PATH = path.resolve(__dirname, "../../frontend/src/data/landing/atlas-insights.json");

/** Just after a weekly rollover of the seed shift (the fixture anchor is a Friday 09:00 UTC). */
const WEEK_START = new Date("2026-12-04T09:00:01Z");
/** Just before the next rollover. */
const WEEK_END = new Date("2026-12-11T08:59:59Z");

const TASK_TITLE = "Resolve payment-service integration";

interface Snapshot {
  project: string;
  task: {
    title: string;
    section: string;
    priority: string;
    status: string;
    assignees: string[];
    overdue: boolean;
  };
  waiting: { idleHoursAtLeast: number; idlePeriods: number; moreIdleThanRestOfProject: boolean };
  handoff: { handoffs: number; unassignedGapHours: number; from: string; to: string };
  /** `unusual`: the Focus metric that pushed this Member past the rest of the Project. */
  focus: { inProgress: number; tasksStarted: number; unusual: "inProgress" | "tasksStarted" };
  statusHistory: { status: string; hours: number; ongoing?: boolean }[];
  assigneeHistory: { assignee: string | null; hours: number; unassignedGap?: boolean; ongoing?: boolean }[];
}

function readSnapshot(): Snapshot {
  const { $comment: _comment, ...snapshot } = JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8"));
  return snapshot;
}

async function userNames(ids: string[]): Promise<Map<string, string>> {
  const { data, error } = await adminClient().from("app_user").select("id, name").in("id", ids);
  assert.ifError(error);
  return new Map(data!.map((user) => [user.id as string, user.name as string]));
}

/** Runs `fn` with the clock at `instant`, so "now" in the pipeline is that instant. */
async function withClockAt<T>(t: TestContext, instant: Date, fn: () => Promise<T>): Promise<T> {
  t.mock.timers.enable({ apis: ["Date"], now: instant.getTime() });
  try {
    return await fn();
  } finally {
    t.mock.timers.reset();
  }
}

const insightOfType = (insights: ProjectInsight[], type: AnomalyType) => {
  const found = insights.filter((insight) => insight.insight_type === type);
  assert.equal(found.length, 1, `one ${type} Insight`);
  return { ...found[0], metrics: found[0].metrics as Record<string, number> };
};

/** The page's names for the pipeline's Focus features. */
const FOCUS_METRIC_ON_PAGE: Record<string, Snapshot["focus"]["unusual"]> = {
  concurrentInProgress: "inProgress",
  tasksStarted: "tasksStarted",
};

/** Recomputes the snapshot from the seeded Project and the real pipeline at `instant`. */
async function computeSnapshot(
  t: TestContext,
  instant: Date,
  ids: { projectId: string; visitorId: string; taskId: string }
): Promise<Snapshot> {
  const { projectId, visitorId, taskId } = ids;
  const { insights, projectIdle, focusResults, timeline } = await withClockAt(t, instant, async () => ({
    insights: await computeProjectInsights(projectId, visitorId),
    projectIdle: (await getProjectWorkflowMetrics(projectId, visitorId)) as { totalIdleHours: number },
    focusResults: detectFocusAnomalies((await extractProjectMetrics(projectId, visitorId)).focus),
    timeline: await getTaskStatusDuration(taskId),
  }));

  // The page features one Task's Waiting and Handoff Insights, and the one Focus Insight.
  assert.equal(insights.length, 3);
  const waiting = insightOfType(insights, "waiting");
  const handoff = insightOfType(insights, "handoff");
  const focus = insightOfType(insights, "focus");
  assert.equal(waiting.entity_id, taskId);
  assert.equal(handoff.entity_id, taskId);
  assert.equal(focus.entity_id, visitorId, "the Focus Insight is about the Demo Visitor");

  // The page calls only the Focus metric that crossed the Project's upper
  // fence unusual; the other is shown as a plain figure.
  const visitorFocus = focusResults.find((result) => result.entityId === visitorId)!;
  assert.ok(visitorFocus.isAnomaly);
  assert.ok(visitorFocus.dominantFeature, "the Focus metric that crossed its fence is named");

  const events = (await getTaskAssigneeEvents(taskId)).sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );
  const names = await userNames(events.map((event) => event.user_id!));
  const { data: task, error } = await adminClient()
    .from("task")
    .select("title, priority, status, due_date, section!task_section_id_fkey(name), task_assignees(user_id)")
    .eq("id", taskId)
    .single();
  assert.ifError(error);
  const assigneeNames = await userNames(task.task_assignees.map((row: { user_id: string }) => row.user_id));

  // The assignee lane spans the same time as the Status lane: unassigned until
  // the first Assignee, then one stretch per change.
  const boundaries = [timeline[0].enteredAt, ...events.map((event) => event.created_at), instant.toISOString()];
  let current: string | null = null;
  let hadAssignee = false;
  const assigneeHistory: Snapshot["assigneeHistory"] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    if (i > 0) {
      const event = events[i - 1];
      current = event.event_type === "assignee_added" ? names.get(event.user_id!)! : null;
      if (current) hadAssignee = true;
    }
    const isLast = i === boundaries.length - 2;
    assigneeHistory.push({
      assignee: current,
      hours: Math.floor(calculateWorkingHours(boundaries[i], boundaries[i + 1])),
      ...(current === null && hadAssignee ? { unassignedGap: true } : {}),
      ...(isLast ? { ongoing: true } : {}),
    });
  }

  const idleHours = waiting.metrics.idleHours;
  return {
    project: "Atlas Mobile Launch",
    task: {
      title: task.title,
      section: (task.section as unknown as { name: string }).name,
      priority: task.priority,
      status: task.status,
      assignees: [...assigneeNames.values()],
      overdue: task.status !== "done" && Date.parse(task.due_date) < instant.getTime(),
    },
    waiting: {
      idleHoursAtLeast: Math.floor(idleHours),
      idlePeriods: waiting.metrics.idleSegmentCount,
      moreIdleThanRestOfProject: idleHours > projectIdle.totalIdleHours - idleHours,
    },
    handoff: {
      handoffs: handoff.metrics.handoffCount,
      unassignedGapHours: handoff.metrics.maxGapHours,
      from: names.get(events.find((event) => event.event_type === "assignee_removed")!.user_id!)!,
      to: assigneeHistory[assigneeHistory.length - 1].assignee!,
    },
    focus: {
      inProgress: focus.metrics.concurrentInProgress,
      tasksStarted: focus.metrics.tasksStarted,
      unusual: FOCUS_METRIC_ON_PAGE[visitorFocus.dominantFeature!],
    },
    statusHistory: timeline.map((segment, i) => ({
      status: segment.status,
      hours: Math.floor(segment.durationHours ?? 0),
      ...(i === timeline.length - 1 ? { ongoing: true } : {}),
    })),
    assigneeHistory,
  };
}

test("the landing page's Atlas Insight figures are what the real Insight pipeline computes", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const demoVisitor = await createAnonymousUser();
  const [workspace] = await json(await api.requestAs(demoVisitor, "/api/workspaces"), 200);
  const { projectId } = await seedDemoWorkspace(demoVisitor.id, workspace.id, WEEK_START);
  const task = (await listTasks(api, demoVisitor, projectId!)).find((row) => row.title === TASK_TITLE)!;
  const ids = { projectId: projectId!, visitorId: demoVisitor.id, taskId: task.id };
  const snapshot = readSnapshot();

  // At the start of the week every figure matches exactly.
  assert.deepEqual(await computeSnapshot(t, WEEK_START, ids), snapshot);

  // By the end of the week only the still-running Idle Time has grown; every
  // claim the page makes about it still holds.
  const weekEnd = await computeSnapshot(t, WEEK_END, ids);
  assert.ok(weekEnd.waiting.idleHoursAtLeast > snapshot.waiting.idleHoursAtLeast);
  const grown = weekEnd.waiting.idleHoursAtLeast - snapshot.waiting.idleHoursAtLeast;
  const withOngoingZeroed = (s: Snapshot) => ({
    ...s,
    waiting: { ...s.waiting, idleHoursAtLeast: 0 },
    statusHistory: s.statusHistory.map((seg) => (seg.ongoing ? { ...seg, hours: 0 } : seg)),
    assigneeHistory: s.assigneeHistory.map((seg) => (seg.ongoing ? { ...seg, hours: 0 } : seg)),
  });
  assert.deepEqual(withOngoingZeroed(weekEnd), withOngoingZeroed(snapshot));
  const lastHours = (s: Snapshot) => s.statusHistory[s.statusHistory.length - 1].hours;
  assert.equal(lastHours(weekEnd), lastHours(snapshot) + grown);
});
