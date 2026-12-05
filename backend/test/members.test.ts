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
