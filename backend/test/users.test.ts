import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi } from "./support/api";
import { adminClient, createAnonymousUser, createRegisteredUser } from "./support/users";

// Until Identity Foundation (ticket 02) swaps in Bearer auth, the API
// identifies callers by X-User-Id. These tests check the helpers' tokens
// against Supabase Auth directly, and the users' data through the API.

test("anonymous sign-in returns a usable anonymous token", async () => {
  const user = await createAnonymousUser();

  const { data, error } = await adminClient().auth.getUser(user.accessToken);

  assert.equal(error, null);
  assert.equal(data.user?.id, user.id);
  assert.equal(data.user?.is_anonymous, true);
});

test("anonymous sign-in creates a Guest who owns a My Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createAnonymousUser();

  const res = await api.request("/api/workspaces", {
    headers: { "X-User-Id": user.id },
  });

  assert.equal(res.status, 200);
  const workspaces = await res.json();
  assert.equal(workspaces.length, 1);
  assert.equal(workspaces[0].name, "My Workspace");
  assert.equal(workspaces[0].owner_user_id, user.id);

  // No API exposes the caller's own profile yet, so read the trigger's row directly.
  const { data: appUser } = await adminClient()
    .from("app_user")
    .select("name, email")
    .eq("id", user.id)
    .single();
  assert.deepEqual(appUser, { name: "Guest", email: null });
});

test("admin-created user returns a usable non-anonymous token", async () => {
  const user = await createRegisteredUser();

  const { data, error } = await adminClient().auth.getUser(user.accessToken);

  assert.equal(error, null);
  assert.equal(data.user?.id, user.id);
  assert.equal(data.user?.is_anonymous, false);
});

test("admin-created user gets their own My Workspace", async (t) => {
  const api = await startApi();
  t.after(api.close);
  const user = await createRegisteredUser();

  const res = await api.request("/api/workspaces", {
    headers: { "X-User-Id": user.id },
  });

  assert.equal(res.status, 200);
  const workspaces = await res.json();
  assert.equal(workspaces.length, 1);
  assert.equal(workspaces[0].owner_user_id, user.id);
});
