import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createProject, createTaskIn, deleteTask, listTasks, type TestProject } from "./support/projects";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

/** The position of each of `project`'s Tasks, Subtasks included, keyed by title. */
async function positionsByTitle(api: TestApi, user: TestUser, project: TestProject) {
  const tasks = await listTasks(api, user, project.projectId);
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
  assert.deepEqual(await positionsByTitle(api, member, project), { Second: 1, Subtask: 2 });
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
  assert.deepEqual(await positionsByTitle(api, member, project), { First: 1, Replacement: 2 });
});

test("a deleted Task's History row records the position it held", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const member = await createRegisteredUser();
  const project = await createProject(api, member, "Project for delete history");

  await createTaskIn(api, member, project, "First");
  const second = await createTaskIn(api, member, project, "Second");
  assert.equal((await deleteTask(api, member, second)).status, 204);

  // A deleted Task is hidden from the API, so read its History directly.
  const { data, error } = await adminClient()
    .from("task_history")
    .select("task_snapshot")
    .eq("task_id", second.id)
    .eq("event_type", "deleted");
  assert.ifError(error);
  assert.deepEqual(
    data!.map((row) => row.task_snapshot.position),
    [2]
  );
});
