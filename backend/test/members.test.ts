import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "crypto";
import type { RoleType } from "../src/types/database";
import { startApi, type TestApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createEmptyProject } from "./support/projects";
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
