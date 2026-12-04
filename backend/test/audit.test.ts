import { test } from "node:test";
import assert from "node:assert/strict";
import { createTask as createTaskInService } from "../src/services/taskService";
import { startApi, type TestApi } from "./support/api";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";

// §5.8 (Q12, C7): a guest's Task changes are recorded in Task History but not
// sealed into the global audit hash chain, so purging Demo Workspaces never
// cuts it. Real users' changes are sealed as before.
//
// Other test files run in parallel and may seal rows of their own, so these
// tests look for this Task's History rows among the newest audit entries
// rather than comparing global counts.

async function json(res: Response, expectedStatus: number) {
  const body = res.status === 204 ? null : await res.json();
  assert.equal(res.status, expectedStatus, JSON.stringify(body));
  return body;
}

function sendJson(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

/** Builds a Project → Section in `user`'s Workspace, named after the Task it will hold. */
async function createProject(api: TestApi, user: TestUser, title: string) {
  const [workspace] = await json(await api.requestAs(user, "/api/workspaces"), 200);
  const project = await json(
    await api.requestAs(
      user,
      "/api/projects",
      sendJson("POST", { name: `Project for ${title}`, workspaceId: workspace.id })
    ),
    201
  );
  const section = await json(
    await api.requestAs(
      user,
      `/api/projects/${project.id}/sections`,
      sendJson("POST", { name: "To do" })
    ),
    201
  );
  return { projectId: project.id as string, sectionId: section.id as string };
}

/** Creates a Task alone in a new Project and Section. */
async function createTask(api: TestApi, user: TestUser, title: string) {
  const { projectId, sectionId } = await createProject(api, user, title);
  return json(
    await api.requestAs(user, `/api/tasks/project/${projectId}`, sendJson("POST", { title, sectionId })),
    201
  );
}

async function historyIds(api: TestApi, user: TestUser, taskId: string): Promise<string[]> {
  const history = await json(await api.requestAs(user, `/api/history/tasks/${taskId}`), 200);
  return history.map((row: { id: string }) => row.id);
}

/** A deleted Task is hidden from the API, so read its History ids directly. */
async function deletedTaskHistoryIds(taskId: string): Promise<string[]> {
  const { data, error } = await adminClient().from("task_history").select("id").eq("task_id", taskId);
  assert.ifError(error);
  return data!.map((row) => row.id);
}

/** The newest audit entries that seal any of `ids`. */
async function auditEntriesFor(api: TestApi, user: TestUser, ids: string[]) {
  const entries = await json(await api.requestAs(user, "/api/history/audit/entries"), 200);
  return entries.filter((e: { task_history_id: string }) => ids.includes(e.task_history_id));
}

test("a guest's Task changes are recorded in Task History but not sealed", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const guest = await createAnonymousUser();

  const parent = await createTask(api, guest, "Guest parent");
  const subtask = await json(
    await api.requestAs(guest, `/api/tasks/${parent.id}/subtasks`, sendJson("POST", { title: "Guest subtask" })),
    201
  );
  // Alone in its Section: deleting a Task beside others currently fails on
  // the position constraint, which is unrelated to auditing.
  const task = await createTask(api, guest, "Guest task");
  const edited = await json(
    await api.requestAs(
      guest,
      `/api/tasks/${task.id}`,
      sendJson("PATCH", { title: "Edited", expectedUpdatedAt: task.updated_at })
    ),
    200
  );
  const moved = await json(
    await api.requestAs(
      guest,
      `/api/tasks/${task.id}/status`,
      sendJson("PATCH", { status: "in_progress", expectedUpdatedAt: edited.updated_at })
    ),
    200
  );
  await json(
    await api.requestAs(
      guest,
      `/api/tasks/${task.id}`,
      sendJson("DELETE", { expectedUpdatedAt: moved.updated_at })
    ),
    204
  );

  // create, edit, status change and delete each add a History row
  const taskIds = await deletedTaskHistoryIds(task.id);
  assert.ok(taskIds.length >= 4, `expected 4+ Task History rows, got ${taskIds.length}`);
  const parentIds = await historyIds(api, guest, parent.id);
  const subtaskIds = await historyIds(api, guest, subtask.id);
  assert.ok(subtaskIds.length >= 1, "Task History should record the Subtask create");
  assert.deepEqual(await auditEntriesFor(api, guest, [...taskIds, ...parentIds, ...subtaskIds]), []);
});

test("a registered user's Task edit is sealed once and the chain stays valid", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const task = await createTask(api, user, "Real task");
  const before = await historyIds(api, user, task.id);

  await json(
    await api.requestAs(
      user,
      `/api/tasks/${task.id}`,
      sendJson("PATCH", { title: "Real task, edited", expectedUpdatedAt: task.updated_at })
    ),
    200
  );

  const added = (await historyIds(api, user, task.id)).filter((id) => !before.includes(id));
  assert.equal(added.length, 1);
  assert.equal((await auditEntriesFor(api, user, added)).length, 1);
  const chain = await json(await api.requestAs(user, "/api/history/audit"), 200);
  assert.equal(chain.valid, true, JSON.stringify(chain));
});

test("Task writes are sealed when the caller doesn't pass the audit flag", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();
  const { projectId, sectionId } = await createProject(api, user, "Default task");

  const task = await createTaskInService({ title: "Default task", projectId, sectionId, userId: user.id });

  const ids = await historyIds(api, user, task.id);
  assert.equal((await auditEntriesFor(api, user, ids)).length, 1);
});
