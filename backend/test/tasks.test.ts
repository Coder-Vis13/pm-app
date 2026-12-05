import { test } from "node:test";
import assert from "node:assert/strict";
import type { Task } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createProject, createTaskIn, type TestProject } from "./support/projects";
import { createRegisteredUser, type TestUser } from "./support/users";

async function deleteTask(api: TestApi, user: TestUser, task: Task) {
  return api.requestAs(user, `/api/tasks/${task.id}`, sendJson("DELETE", { expectedUpdatedAt: task.updated_at }));
}

async function sectionPositions(api: TestApi, user: TestUser, project: TestProject) {
  const tasks: Task[] = await json(await api.requestAs(user, `/api/tasks/project/${project.projectId}`), 200);
  return Object.fromEntries(tasks.map((task) => [task.title, task.position]));
}

test("deleting a Task beside other Tasks and a Subtask in its Section closes the gap", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const project = await createProject(api, member, "Project for sibling delete");

  const first = await createTaskIn(api, member, project, "First");
  const second = await createTaskIn(api, member, project, "Second");
  await json(
    await api.requestAs(member, `/api/tasks/${second.id}/subtasks`, sendJson("POST", { title: "Subtask" })),
    201
  );

  assert.equal((await deleteTask(api, member, first)).status, 204);
  assert.deepEqual(await sectionPositions(api, member, project), { Second: 1, Subtask: 2 });
});

test("a Task added after deleting the last Task in its Section takes the freed position", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const project = await createProject(api, member, "Project for re-adding");

  await createTaskIn(api, member, project, "First");
  const last = await createTaskIn(api, member, project, "Last");
  assert.equal((await deleteTask(api, member, last)).status, 204);

  await createTaskIn(api, member, project, "Replacement");
  assert.deepEqual(await sectionPositions(api, member, project), { First: 1, Replacement: 2 });
});
