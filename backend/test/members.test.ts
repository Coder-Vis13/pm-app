import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "crypto";
import { startApi } from "./support/api";
import { json, sendJson } from "./support/http";
import { createEmptyProject } from "./support/projects";
import { adminClient, createRegisteredUser } from "./support/users";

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

  assert.equal(response.status, 400);
});
