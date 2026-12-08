import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi, type TestApi } from "./support/api";
import { json } from "./support/http";
import { createRegisteredUser, type TestUser } from "./support/users";

// Auth ticket 01: a user who signed up with email, password and name (and
// confirmed their email) is a registered user, not a Demo Visitor.

async function ownWorkspace(api: TestApi, user: TestUser) {
  const workspaces = await json(await api.requestAs(user, "/api/workspaces"), 200);
  return workspaces.find((workspace: { owner_user_id: string }) => workspace.owner_user_id === user.id);
}

async function nameAsMember(api: TestApi, user: TestUser, workspaceId: string) {
  const members = await json(
    await api.requestAs(user, `/api/workspaces/${workspaceId}/members`),
    200
  );
  const self = members.find((member: { user_id: string }) => member.user_id === user.id);
  return self?.app_user?.name;
}

test("a signed-up user's token is accepted and they own a Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser({ name: "Ada Lovelace" });

  const workspace = await ownWorkspace(api, user);

  assert.ok(workspace, "the signed-up user owns a Workspace");
});

test("a signed-up user is not a Demo Visitor: /api/demo/* refuses them", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser({ name: "Ada Lovelace" });

  const setup = await api.requestAs(user, "/api/demo/workspace", { method: "POST" });
  const reset = await api.requestAs(user, "/api/demo/workspace/reset", { method: "POST" });

  assert.equal(setup.status, 403);
  assert.equal(reset.status, 403);
});

test("the name given at sign-up is the user's name in the app", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser({ name: "  Ada Lovelace  " });
  const workspace = await ownWorkspace(api, user);

  assert.equal(await nameAsMember(api, user, workspace.id), "Ada Lovelace");
});

test("without a name, the user's name falls back to their email's local part", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser({ name: "   " });
  const workspace = await ownWorkspace(api, user);

  assert.equal(await nameAsMember(api, user, workspace.id), user.email.split("@")[0]);
});
