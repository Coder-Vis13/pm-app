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

/** Overwrites `user`'s Workspace Member row in `workspaceId` with `role`. */
async function setWorkspaceRole(workspaceId: string, user: TestUser, role: RoleType) {
  const { error } = await adminClient()
    .from("workspace_members")
    .update({ role })
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id);
  assert.ifError(error);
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

  const body = await json(response, 403);
  assert.equal(body.error, "This action needs the Workspace Editor role or higher");
  const projects = await json(await api.requestAs(owner, `/api/projects/workspace/${workspace.id}`), 200);
  assert.deepEqual(projects, []);
});

for (const [role, roleName] of [["editor", "Editor"], ["admin", "Admin"]] as const) {
  test(`a Workspace ${roleName} can create a Project and becomes its Project Admin`, async (t) => {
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
  await setWorkspaceRole(workspace.id, owner, "viewer");

  await json(await createProjectAs(api, owner, workspace.id), 201);
});

test("a Workspace Editor demoted to Viewer can't create a Project from then on", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const workspace = await ownedWorkspace(api, owner);
  const member = await workspaceMember(workspace.id, "editor");
  await json(await createProjectAs(api, member, workspace.id, "Before"), 201);

  await json(
    await api.requestAs(
      owner,
      `/api/workspaces/${workspace.id}/members/${member.id}`,
      sendJson("PATCH", { role: "viewer" })
    ),
    200
  );

  const body = await json(await createProjectAs(api, member, workspace.id, "After"), 403);
  assert.equal(body.error, "This action needs the Workspace Editor role or higher");
  const projects = await json(await api.requestAs(owner, `/api/projects/workspace/${workspace.id}`), 200);
  assert.deepEqual(projects.map((project: { name: string }) => project.name), ["Before"]);
});

test("the Workspace list tells the caller their Workspace Role", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const workspace = await ownedWorkspace(api, owner);
  const viewer = await workspaceMember(workspace.id, "viewer");
  // The Owner counts as Admin, whatever their Workspace Member row says.
  await setWorkspaceRole(workspace.id, owner, "editor");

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
