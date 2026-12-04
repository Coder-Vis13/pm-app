import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import { createAnonymousUser, type TestUser } from "./support/users";

// DM-8: one demo visitor can't read or change another visitor's Workspace.

async function json(res: Response, expectedStatus: number) {
  const body = await res.json();
  assert.equal(res.status, expectedStatus, JSON.stringify(body));
  return body;
}

function sendJson(method: string, body: unknown): RequestInit {
  return { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

/** Builds a Workspace → Project → Section → Task chain owned by `visitor`. */
async function createOwnData(api: TestApi, visitor: TestUser) {
  const [workspace] = await json(await api.requestAs(visitor, "/api/workspaces"), 200);
  const project = await json(
    await api.requestAs(
      visitor,
      "/api/projects",
      sendJson("POST", { name: "Private project", workspaceId: workspace.id })
    ),
    201
  );
  const section = await json(
    await api.requestAs(
      visitor,
      `/api/projects/${project.id}/sections`,
      sendJson("POST", { name: "To do" })
    ),
    201
  );
  const task = await json(
    await api.requestAs(
      visitor,
      `/api/tasks/project/${project.id}`,
      sendJson("POST", { title: "Private task", sectionId: section.id })
    ),
    201
  );
  return { workspaceId: workspace.id, projectId: project.id, taskId: task.id };
}

test("a demo visitor can't reach another visitor's Workspace, Project or Task", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitorA = await createAnonymousUser();
  const visitorB = await createAnonymousUser();
  const a = await createOwnData(api, visitorA);

  const attempts: [string, string, RequestInit?][] = [
    ["read A's Workspace", `/api/workspaces/${a.workspaceId}`],
    ["rename A's Workspace", `/api/workspaces/${a.workspaceId}`, sendJson("PATCH", { name: "x" })],
    ["list A's Projects", `/api/projects/workspace/${a.workspaceId}`],
    ["read A's Project", `/api/projects/${a.projectId}`],
    ["rename A's Project", `/api/projects/${a.projectId}`, sendJson("PATCH", { name: "x" })],
    ["list A's Tasks", `/api/tasks/project/${a.projectId}`],
    ["read A's Task", `/api/tasks/${a.taskId}`],
    ["edit A's Task", `/api/tasks/${a.taskId}`, sendJson("PATCH", { title: "x" })],
    ["delete A's Task", `/api/tasks/${a.taskId}`, { method: "DELETE" }],
  ];

  for (const [action, path, init] of attempts) {
    const res = await api.requestAs(visitorB, path, init);
    assert.ok([403, 404].includes(res.status), `B could ${action}: ${res.status}`);
  }

  // A's data is untouched and still A's.
  const task = await json(await api.requestAs(visitorA, `/api/tasks/${a.taskId}`), 200);
  assert.equal(task.title, "Private task");
  const project = await json(await api.requestAs(visitorA, `/api/projects/${a.projectId}`), 200);
  assert.equal(project.name, "Private project");
});

test("a demo visitor sees only their own Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitorA = await createAnonymousUser();
  const visitorB = await createAnonymousUser();
  const a = await createOwnData(api, visitorA);

  const workspaces = await json(await api.requestAs(visitorB, "/api/workspaces"), 200);

  assert.equal(workspaces.length, 1);
  assert.notEqual(workspaces[0].id, a.workspaceId);
  assert.equal(workspaces[0].owner_user_id, visitorB.id);
});

test("the old x-demo-mode header doesn't switch a caller out of their own Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const visitor = await createAnonymousUser();

  const workspaces = await json(
    await api.requestAs(visitor, "/api/workspaces", { headers: { "x-demo-mode": "true" } }),
    200
  );

  assert.equal(workspaces.length, 1);
  assert.equal(workspaces[0].owner_user_id, visitor.id);
});
