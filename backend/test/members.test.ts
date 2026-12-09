import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "crypto";
import type { RoleType } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createEmptyProject, createProject, createTaskIn } from "./support/projects";
import { adminClient, createRegisteredUser, type TestUser } from "./support/users";

// Ticket 20: the Project Members dialog behind "Edit team" lists the
// Workspace's Members to add from, and adds them through the Project-member API.

test("a Workspace Member can list the Workspace's Members; an outsider gets 403", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const teammate = await createRegisteredUser();
  const outsider = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  // No API adds Workspace Members yet (Invitations will), so add the Member directly.
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspace.id, user_id: teammate.id, role: "viewer" });
  assert.ifError(error);

  const members = await json(
    await api.requestAs(teammate, `/api/workspaces/${workspace.id}/members`),
    200
  );

  assert.deepEqual(
    Object.fromEntries(
      members.map((member: { user_id: string; role: string }) => [member.user_id, member.role])
    ),
    { [owner.id]: "admin", [teammate.id]: "viewer" }
  );
  assert.ok(members.every((member: { app_user: { id: string } | null }) => member.app_user?.id));

  const denied = await api.requestAs(outsider, `/api/workspaces/${workspace.id}/members`);
  assert.equal(denied.status, 403);
});

// Membership & Roles ticket 02: Workspace settings → Members shows each
// Member's name, email and Workspace Role, and marks the Workspace Owner.

test("the Workspace Members list gives each Member's email and marks only the Workspace Owner", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser({ name: "Olive Owner" });
  const teammate = await createRegisteredUser({ name: "Tess Teammate" });
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspace.id, user_id: teammate.id, role: "editor" });
  assert.ifError(error);

  const members = await json(
    await api.requestAs(teammate, `/api/workspaces/${workspace.id}/members`),
    200
  );

  type Row = { user_id: string; is_owner: boolean; app_user: { name: string; email: string } };
  assert.deepEqual(
    Object.fromEntries(
      members.map((member: Row) => [
        member.user_id,
        { name: member.app_user.name, email: member.app_user.email, isOwner: member.is_owner },
      ])
    ),
    {
      [owner.id]: { name: "Olive Owner", email: owner.email, isOwner: true },
      [teammate.id]: { name: "Tess Teammate", email: teammate.email, isOwner: false },
    }
  );
});

test("the Workspace Owner is listed as Admin even if their Workspace Member row says otherwise", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const { error } = await adminClient()
    .from("workspace_members")
    .update({ role: "viewer" })
    .eq("workspace_id", workspace.id)
    .eq("user_id", owner.id);
  assert.ifError(error);

  const members = await json(
    await api.requestAs(owner, `/api/workspaces/${workspace.id}/members`),
    200
  );

  assert.deepEqual(
    members.map((member: { user_id: string; role: string }) => [member.user_id, member.role]),
    [[owner.id, "admin"]]
  );
});

test("adding someone who isn't a Workspace Member to a Project returns 400", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const outsider = await createRegisteredUser();
  const { projectId } = await createEmptyProject(api, owner, "Team Project");

  const response = await api.requestAs(
    owner,
    `/api/projects/${projectId}/members`,
    sendJson("POST", { memberUserId: outsider.id, role: "editor" })
  );

  assert.equal(response.status, 400);
});

test("adding a Project Member with an unknown Role returns 400", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const teammate = await createRegisteredUser();
  const { workspaceId, projectId } = await createEmptyProject(api, owner, "Team Project");
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: teammate.id, role: "viewer" });
  assert.ifError(error);

  const response = await api.requestAs(
    owner,
    `/api/projects/${projectId}/members`,
    sendJson("POST", { memberUserId: teammate.id, role: "owner" })
  );

  const body = await json(response, 400);
  assert.equal(body.error, "Role must be Admin, Editor or Viewer");
});

// Membership & Roles ticket 03: a Workspace Admin changes a Member's Workspace
// Role; the Workspace Owner's Role can't be changed.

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

function changeWorkspaceRole(
  api: TestApi,
  actor: TestUser,
  workspaceId: string,
  memberUserId: string,
  role: string
) {
  return api.requestAs(
    actor,
    `/api/workspaces/${workspaceId}/members/${memberUserId}`,
    sendJson("PATCH", { role })
  );
}

/** Each Member's Workspace Role, by user ID, as GET Members reports it to `user`. */
async function workspaceRoles(api: TestApi, user: TestUser, workspaceId: string) {
  const members = await json(await api.requestAs(user, `/api/workspaces/${workspaceId}/members`), 200);
  return Object.fromEntries(
    members.map((member: { user_id: string; role: string }) => [member.user_id, member.role])
  );
}

test("a Workspace Admin changes a Member's Workspace Role and the Members list shows it", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const admin = await workspaceMember(workspace.id, "admin");
  const teammate = await workspaceMember(workspace.id, "editor");

  const updated = await json(
    await changeWorkspaceRole(api, admin, workspace.id, teammate.id, "viewer"),
    200
  );

  assert.equal(updated.role, "viewer");
  assert.deepEqual(await workspaceRoles(api, owner, workspace.id), {
    [owner.id]: "admin",
    [admin.id]: "admin",
    [teammate.id]: "viewer",
  });
});

for (const [role, roleName] of [["editor", "Editor"], ["viewer", "Viewer"]] as const) {
  test(`a Workspace ${roleName} can't change a Member's Workspace Role`, async (t) => {
    const api = await startApi();
    t.after(api.close);
    const owner = await createRegisteredUser();
    const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
    const actor = await workspaceMember(workspace.id, role);
    const teammate = await workspaceMember(workspace.id, "editor");

    const response = await changeWorkspaceRole(api, actor, workspace.id, teammate.id, "admin");

    const body = await json(response, 403);
    assert.equal(body.error, "This action needs the Workspace Admin role or higher");
    assert.equal((await workspaceRoles(api, owner, workspace.id))[teammate.id], "editor");
  });
}

test("nobody can change the Workspace Owner's Workspace Role, not even the Owner", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const admin = await workspaceMember(workspace.id, "admin");

  for (const actor of [admin, owner]) {
    const response = await changeWorkspaceRole(api, actor, workspace.id, owner.id, "viewer");

    const body = await json(response, 403);
    assert.equal(body.error, "The Workspace Owner's Role can't be changed");
  }
  // The Owner still counts as Admin: they can still change others' Roles.
  await json(await changeWorkspaceRole(api, owner, workspace.id, admin.id, "editor"), 200);
});

test("changing a Member to an unknown Workspace Role returns 400", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const teammate = await workspaceMember(workspace.id, "editor");

  for (const role of ["owner", ""]) {
    const response = await changeWorkspaceRole(api, owner, workspace.id, teammate.id, role);

    const body = await json(response, 400);
    assert.equal(body.error, "Role must be Admin, Editor or Viewer");
  }
  assert.equal((await workspaceRoles(api, owner, workspace.id))[teammate.id], "editor");
});

test("changing the Workspace Role of someone who isn't a Workspace Member returns 404", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const outsider = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);

  const response = await changeWorkspaceRole(api, owner, workspace.id, outsider.id, "editor");

  const body = await json(response, 404);
  assert.equal(body.error, "Workspace Member not found");
  assert.equal(outsider.id in (await workspaceRoles(api, owner, workspace.id)), false);
});

// Membership & Roles ticket 04: remove a Member, or leave a Workspace.

function removeWorkspaceMember(api: TestApi, actor: TestUser, workspaceId: string, memberId: string) {
  return api.requestAs(actor, `/api/workspaces/${workspaceId}/members/${memberId}`, { method: "DELETE" });
}

/** Makes existing user `user` a Member of `workspaceId` with `role`. */
async function addWorkspaceMember(workspaceId: string, user: TestUser, role: RoleType) {
  const { error } = await adminClient()
    .from("workspace_members")
    .insert({ id: randomUUID(), workspace_id: workspaceId, user_id: user.id, role });
  assert.ifError(error);
}

/** Makes `user` a Project Member and Assignee of a new Task in `project`; returns the Task. */
async function involveInProject(
  api: TestApi,
  owner: TestUser,
  user: TestUser,
  project: { projectId: string; sectionId: string }
) {
  await json(
    await api.requestAs(
      owner,
      `/api/projects/${project.projectId}/members`,
      sendJson("POST", { memberUserId: user.id, role: "editor" })
    ),
    201
  );
  const task = await createTaskIn(api, owner, project, "Write the brief");
  await json(
    await api.requestAs(
      owner,
      `/api/tasks/${task.id}/assignees`,
      sendJson("POST", { assigneeId: user.id, expectedUpdatedAt: task.updated_at })
    ),
    201
  );
  return task;
}

test("a Workspace Admin removes a Member, who disappears from the list and loses access to the Projects", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Roadmap");
  const admin = await workspaceMember(project.workspaceId, "admin");
  const teammate = await workspaceMember(project.workspaceId, "editor");
  await json(await api.requestAs(teammate, `/api/projects/${project.projectId}`), 200);

  await json(await removeWorkspaceMember(api, admin, project.workspaceId, teammate.id), 204);

  assert.deepEqual(await workspaceRoles(api, owner, project.workspaceId), {
    [owner.id]: "admin",
    [admin.id]: "admin",
  });
  assert.equal((await api.requestAs(teammate, `/api/projects/${project.projectId}`)).status, 403);
});

test("removing a Member also removes their Project memberships and Task assignments there, but keeps their Task History", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const project = await createProject(api, owner, "Roadmap");
  const teammate = await workspaceMember(project.workspaceId, "editor");
  const task = await involveInProject(api, owner, teammate, project);
  // The teammate's own edit gives them Task History.
  const current = await json(await api.requestAs(owner, `/api/tasks/${task.id}`), 200);
  await json(
    await api.requestAs(
      teammate,
      `/api/tasks/${task.id}`,
      sendJson("PATCH", { title: "Edited", expectedUpdatedAt: current.updated_at })
    ),
    200
  );
  const historyOf = async (user: TestUser) => {
    const { data, error } = await adminClient().from("task_history").select("id").eq("actor_id", user.id);
    assert.ifError(error);
    return (data ?? []).length;
  };
  const historyBefore = await historyOf(teammate);
  assert.ok(historyBefore > 0);

  await json(await removeWorkspaceMember(api, owner, project.workspaceId, teammate.id), 204);

  const projectMembers = await json(await api.requestAs(owner, `/api/projects/${project.projectId}/members`), 200);
  assert.deepEqual(projectMembers.map((row: { user_id: string }) => row.user_id), [owner.id]);
  const assignees = await json(await api.requestAs(owner, `/api/tasks/${task.id}/assignees`), 200);
  assert.deepEqual(assignees, []);
  assert.equal(await historyOf(teammate), historyBefore);
});

test("removing a Member from one Workspace leaves their membership in another untouched", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const ownerA = await createRegisteredUser();
  const ownerB = await createRegisteredUser();
  const projectA = await createProject(api, ownerA, "A's Project");
  const projectB = await createProject(api, ownerB, "B's Project");
  const shared = await workspaceMember(projectA.workspaceId, "editor");
  await addWorkspaceMember(projectB.workspaceId, shared, "editor");
  const task = await involveInProject(api, ownerB, shared, projectB);

  await json(await removeWorkspaceMember(api, ownerA, projectA.workspaceId, shared.id), 204);

  assert.equal((await workspaceRoles(api, ownerB, projectB.workspaceId))[shared.id], "editor");
  const projectMembers = await json(await api.requestAs(ownerB, `/api/projects/${projectB.projectId}/members`), 200);
  assert.ok(projectMembers.some((row: { user_id: string }) => row.user_id === shared.id));
  const assignees = await json(await api.requestAs(ownerB, `/api/tasks/${task.id}/assignees`), 200);
  assert.equal(assignees.length, 1);
});

test("the Workspace Owner can't be removed, not even by an Admin, and can't leave", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
  const admin = await workspaceMember(workspace.id, "admin");

  for (const actor of [admin, owner]) {
    const body = await json(await removeWorkspaceMember(api, actor, workspace.id, owner.id), 403);
    assert.equal(body.error, "The Workspace Owner can't be removed or leave the Workspace");
  }
  assert.equal((await workspaceRoles(api, owner, workspace.id))[owner.id], "admin");
});

for (const [role, roleName] of [["editor", "Editor"], ["viewer", "Viewer"]] as const) {
  test(`a Workspace ${roleName} can't remove someone else, but can leave`, async (t) => {
    const api = await startApi();
    t.after(api.close);
    const owner = await createRegisteredUser();
    const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);
    const actor = await workspaceMember(workspace.id, role);
    const teammate = await workspaceMember(workspace.id, "editor");

    const denied = await json(await removeWorkspaceMember(api, actor, workspace.id, teammate.id), 403);
    assert.equal(denied.error, "This action needs the Workspace Admin role or higher");
    assert.equal((await workspaceRoles(api, owner, workspace.id))[teammate.id], "editor");

    await json(await removeWorkspaceMember(api, actor, workspace.id, actor.id), 204);

    const roles = await workspaceRoles(api, owner, workspace.id);
    assert.equal(roles[actor.id], undefined);
    assert.equal(roles[teammate.id], "editor");
  });
}

test("removing someone who isn't a Workspace Member returns 404", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const owner = await createRegisteredUser();
  const stranger = await createRegisteredUser();
  const [workspace] = await json(await api.requestAs(owner, "/api/workspaces"), 200);

  assert.equal((await removeWorkspaceMember(api, owner, workspace.id, stranger.id)).status, 404);
});
