import { randomUUID } from "node:crypto";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { StatusType, Task } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendAs } from "./support/http";
import {
  createEmptyProject,
  createProject,
  createSectionIn,
  createTaskIn,
  deleteTask,
  listTasks,
} from "./support/projects";
import { createRegisteredUser, type TestUser } from "./support/users";

async function overviewCore(api: TestApi, user: TestUser, projectId: string) {
  return json(await api.requestAs(user, `/api/metrics/projects/${projectId}/overview-core`), 200);
}

interface NewTask {
  status: StatusType;
  dueDate?: string;
}

function tasks(count: number, status: StatusType): NewTask[] {
  return Array.from({ length: count }, () => ({ status }));
}

/** A new Project with a Task for each of `newTasks`; `created` is in the same order. */
async function projectWith(api: TestApi, user: TestUser, newTasks: NewTask[]) {
  const { projectId, sectionId } = await createProject(api, user, `Health ${randomUUID()}`);
  const created: Task[] = [];
  for (const [index, task] of newTasks.entries()) {
    const body = { title: `Task ${index + 1}`, sectionId, ...task };
    created.push(await sendAs(api, user, "POST", `/api/tasks/project/${projectId}`, body, 201));
  }
  return { projectId, created };
}

async function health(api: TestApi, user: TestUser, projectId: string) {
  const { overview } = await overviewCore(api, user, projectId);
  const { status, summary } = overview.health;
  return { status, summary };
}

// Ticket 36: a Healthy Project's summary agrees with its Attention Items.
const WORK_TO_REVIEW = { status: "healthy", summary: "Project is on track, but has work to review." };

test("a Healthy Project with an Idle or Overdue Task says there is work to review", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const attentionItems: NewTask[] = [
    { status: "blocked" },
    { status: "waiting" },
    { status: "in_progress", dueDate: "2020-01-01" },
  ];

  for (const item of attentionItems) {
    const { projectId } = await projectWith(api, user, [...tasks(2, "done"), ...tasks(4, "in_progress"), item]);

    assert.deepEqual(await health(api, user, projectId), WORK_TO_REVIEW, JSON.stringify(item));
  }
});

test("a Healthy Project with an Open Dependency says there is work to review", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const { projectId, created } = await projectWith(api, user, [...tasks(2, "done"), ...tasks(4, "to_do")]);
  const [upstream, downstream] = created.slice(2);

  const dependency = { blockingTaskId: upstream.id, blockedTaskId: downstream.id };
  await sendAs(api, user, "POST", "/api/dependencies", dependency, 201);

  assert.deepEqual(await health(api, user, projectId), WORK_TO_REVIEW);
});

test("strong completion momentum also says there is work to review", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();

  const { projectId } = await projectWith(api, user, [
    ...tasks(9, "done"),
    ...tasks(2, "in_progress"),
    ...tasks(1, "blocked"),
  ]);

  assert.deepEqual(await health(api, user, projectId), {
    status: "healthy",
    summary: "Project is on track with strong completion momentum, but has work to review.",
  });
});

test("a Healthy Project with no Attention Items keeps its summary", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const stable = await projectWith(api, user, [...tasks(1, "done"), ...tasks(1, "in_progress")]);
  const momentum = await projectWith(api, user, tasks(2, "done"));

  assert.deepEqual(await health(api, user, stable.projectId), {
    status: "healthy",
    summary: "Project workflow is stable with no major blockers detected.",
  });
  assert.deepEqual(await health(api, user, momentum.projectId), {
    status: "healthy",
    summary: "Project is progressing well with strong completion momentum.",
  });
});

test("overview-core lastUpdatedAt is the Project's creation time when it has no Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const { projectId, project } = await createEmptyProject(api, user, "No tasks yet");

  const core = await overviewCore(api, user, projectId);

  assert.equal(Date.parse(core.lastUpdatedAt), Date.parse(project.created_at));
});

test("overview-core lastUpdatedAt follows the latest Task change, deletes included", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const { projectId } = await createEmptyProject(api, user, "Busy project");
  const section = await createSectionIn(api, user, projectId, "To do");

  const task = await createTaskIn(api, user, { projectId, sectionId: section.id }, "First task");
  const afterCreate = await overviewCore(api, user, projectId);
  assert.equal(Date.parse(afterCreate.lastUpdatedAt), Date.parse(task.updated_at));

  const res = await deleteTask(api, user, task);
  assert.equal(res.status, 204);
  const afterDelete = await overviewCore(api, user, projectId);
  assert.ok(
    Date.parse(afterDelete.lastUpdatedAt) > Date.parse(afterCreate.lastUpdatedAt),
    "deleting a Task counts as an update"
  );
  assert.deepEqual(await listTasks(api, user, projectId), []);
});
