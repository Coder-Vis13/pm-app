import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "crypto";
import type { RoleType, Task } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createProject, createTaskIn, listTasks } from "./support/projects";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

// Membership & Roles ticket 01: Workspace Roles are enforced.

/** `owner`'s Workspace, via the API. */
async function ownedWorkspace(api: TestApi, owner: TestUser): Promise<{ id: string }> {
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  return workspace;
}

/** A new user who is a Member of `workspaceId` with `role`. */
async function workspaceMember(workspaceId: string, role: RoleType): Promise<TestUser> {
  const member = await createRegisteredUser();
  // No API adds Workspace Members yet (Invitations will), so add the Member directly.
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: member.id, role });
  assert.ifError(error);
  return member;
}

function createProjectAs(api: TestApi, user: TestUser, workspaceId: string, name = "Roadmap") {
  return api.requestAs(user, "/api/projects", sendJson("POST", { name, workspaceId }));
}

test("a Workspace Viewer can't create a Project", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const workspace = await ownedWorkspace(api, owner);
  const viewer = await workspaceMember(workspace.id, "viewer");

  const response = await createProjectAs(api, viewer, workspace.id);

  assert.equal(response.status, 403);
  const projects = await json(await api.requestAs(owner, `/api/projects/workspace/${workspace.id}`), 200);
  assert.deepEqual(projects, []);
});

for (const role of ["editor", "admin"] as const) {
  test(`a Workspace ${role} can create a Project and becomes its Project Admin`, async (t) => {
    const api = await startApi();
    t.after(api.close);
    const owner = await createRegisteredUser();
    const workspace = await ownedWorkspace(api, owner);
    const creator = await workspaceMember(workspace.id, role);

    const project = await json(await createProjectAs(api, creator, workspace.id), 201);

    const members = await json(await api.requestAs(creator, `/api/projects/${project.id}/members`), 200);
    assert.deepEqual(
      members.map((member: { user_id: string; role: string }) => [member.user_id, member.role]),
      [[creator.id, "admin"]]
    );
  });
}

test("the Workspace Owner counts as Admin, whatever their Workspace Member row says", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const workspace = await ownedWorkspace(api, owner);
  const { error } = await adminClient()
    .from("workspace_members")
    .update({ role: "viewer" })
    .eq("workspace_id", workspace.id)
    .eq("user_id", owner.id);
  assert.ifError(error);

  await json(await createProjectAs(api, owner, workspace.id), 201);
});

test("the Workspace list tells the caller their Workspace Role", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const workspace = await ownedWorkspace(api, owner);
  const viewer = await workspaceMember(workspace.id, "viewer");
  // The Owner counts as Admin, whatever their Workspace Member row says.
  const { error } = await adminClient()
    .from("workspace_members")
    .update({ role: "editor" })
    .eq("workspace_id", workspace.id)
    .eq("user_id", owner.id);
  assert.ifError(error);

  const asViewer = await json(await api.requestAs(viewer, "/api/workspaces"), 200);
  const asOwner = await json(await api.requestAs(owner, "/api/workspaces"), 200);

  const roleIn = (rows: { id: string; role: string }[]) => rows.find((row) => row.id === workspace.id)?.role;
  assert.equal(roleIn(asViewer), "viewer");
  assert.equal(roleIn(asOwner), "admin");
});

function editTask(api: TestApi, user: TestUser, task: Task) {
  return api.requestAs(
    user,
    `/api/tasks/${task.id}`,
    sendJson("PATCH", { title: "Edited", expectedUpdatedAt: task.updated_at })
  );
}

test("a Workspace Admin who is only an implicit Project Viewer manages its Members but can't edit its Tasks", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Owner's Project");
  const task = await createTaskIn(api, owner, project, "Write the brief");
  const workspaceAdmin = await workspaceMember(project.workspaceId, "admin");
  const teammate = await workspaceMember(project.workspaceId, "viewer");

  await json(
    await api.requestAs(
      workspaceAdmin,
      `/api/projects/${project.projectId}/members`,
      sendJson("POST", { memberUserId: teammate.id, role: "editor" })
    ),
    201
  );
  const members = await json(
    await api.requestAs(workspaceAdmin, `/api/projects/${project.projectId}/members`),
    200
  );
  assert.ok(members.some((member: { user_id: string; role: string }) =>
    member.user_id === teammate.id && member.role === "editor"));
  await json(
    await api.requestAs(
      workspaceAdmin,
      `/api/projects/${project.projectId}/members/${teammate.id}`,
      { method: "DELETE" }
    ),
    204
  );

  assert.equal((await editTask(api, workspaceAdmin, task)).status, 403);
});

test("a Workspace Member with no Project Role can view the Project, but can't edit its Tasks or be an Assignee", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Owner's Project");
  const task = await createTaskIn(api, owner, project, "Write the brief");
  const member = await workspaceMember(project.workspaceId, "editor");

  await json(await api.requestAs(member, `/api/projects/${project.projectId}`), 200);
  const tasks = await listTasks(api, member, project.projectId);
  assert.deepEqual(tasks.map((row) => row.id), [task.id]);
  const projectMembers = await json(
    await api.requestAs(member, `/api/projects/${project.projectId}/members`),
    200
  );
  assert.deepEqual(projectMembers.map((row: { user_id: string }) => row.user_id), [owner.id]);

  assert.equal((await editTask(api, member, task)).status, 403);

  const assign = await api.requestAs(
    owner,
    `/api/tasks/${task.id}/assignees`,
    sendJson("POST", { assigneeId: member.id, expectedUpdatedAt: task.updated_at })
  );
  assert.equal(assign.status, 400);
  const assignees = await json(await api.requestAs(owner, `/api/tasks/${task.id}/assignees`), 200);
  assert.deepEqual(assignees, []);
});
