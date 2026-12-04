import { randomUUID } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import { INSIGHT_CACHE_MINUTES } from "../src/services/insightsService";
import type { StatusType, Task } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createProject, createTaskIn } from "./support/projects";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

// §5.9 (Q7, C10; DM-11): reading a Project's Insights recomputes them when
// none are stored or the newest is INSIGHT_CACHE_MINUTES (15) minutes old or more.
//
// The Project built below always yields one Waiting Insight: three Tasks are
// Blocked once and the Idle Task is Blocked twice, so its count of idle
// periods is above the rest of the Project regardless of how many hours pass.

interface Insight {
  id: string;
  insight_type: string;
  entity_id: string;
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

  return { workspaceId: project.workspaceId, projectId: project.projectId, idleTask };
}

async function readInsights(api: TestApi, user: TestUser, projectId: string): Promise<Insight[]> {
  return json(await api.requestAs(user, `/api/insights/projects/${projectId}`), 200);
}

/** Makes the Project's stored Insights look `minutes` old. */
async function backdateInsights(projectId: string, minutes: number) {
  const computedAt = new Date(Date.now() - minutes * 60 * 1000).toISOString();
  const { error } = await adminClient()
    .from("project_insights")
    .update({ computed_at: computedAt })
    .eq("project_id", projectId);
  assert.ifError(error);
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

test(`a second read within ${INSIGHT_CACHE_MINUTES} minutes returns the stored Insights`, async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId } = await createProjectWithIdleTask(api, owner);

  const first = await readInsights(api, owner, projectId);
  const second = await readInsights(api, owner, projectId);

  assert.ok(first.length > 0);
  assert.deepEqual(second, first);
});

test(`reading Insights ${INSIGHT_CACHE_MINUTES} minutes old or more recomputes them, so Task edits show up`, async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const { projectId, idleTask } = await createProjectWithIdleTask(api, owner);
  const computed = await readInsights(api, owner, projectId);

  await json(
    await api.requestAs(
      owner,
      `/api/tasks/${idleTask.id}`,
      sendJson("PATCH", { title: "Renamed Task", expectedUpdatedAt: idleTask.updated_at })
    ),
    200
  );
  // Not yet expired, so the stored Insights are returned without the edit.
  const cached = await readInsights(api, owner, projectId);
  assert.match(waitingInsightFor(cached, idleTask.id).narrative, /Idle Task/);

  await backdateInsights(projectId, INSIGHT_CACHE_MINUTES);

  const recomputed = await readInsights(api, owner, projectId);
  const insight = waitingInsightFor(recomputed, idleTask.id);
  assert.match(insight.narrative, /Renamed Task/);
  assert.ok(Date.parse(insight.computed_at) > Date.parse(computed[0].computed_at));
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
  // No API adds Workspace Members yet (Invitations will), so add the Member directly.
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: viewer.id, role: "viewer" });
  assert.ifError(error);
  await json(
    await api.requestAs(
      owner,
      `/api/projects/${projectId}/members`,
      sendJson("POST", { memberUserId: viewer.id, role: "viewer" })
    ),
    201
  );

  const insights = await readInsights(api, viewer, projectId);

  waitingInsightFor(insights, idleTask.id);
});
