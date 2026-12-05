import { test } from "node:test";
import assert from "node:assert/strict";
import { startApi } from "./support/api";
import {
  adminClient,
  createAnonymousUser,
  createRegisteredUser,
  type TestUser,
} from "./support/users";

// These tests check the helpers' tokens against Supabase Auth directly, and
// the users' data through the API.

const userKinds: { name: string; create: () => Promise<TestUser>; isAnonymous: boolean }[] = [
  { name: "anonymous sign-in", create: createAnonymousUser, isAnonymous: true },
  { name: "admin-created user", create: createRegisteredUser, isAnonymous: false },
];

for (const { name, create, isAnonymous } of userKinds) {
  test(`${name} returns a usable ${isAnonymous ? "anonymous" : "non-anonymous"} token`, async () => {
    const user = await create();

    const { data, error } = await adminClient().auth.getUser(user.accessToken);

    assert.equal(error, null);
    assert.equal(data.user?.id, user.id);
    assert.equal(data.user?.is_anonymous, isAnonymous);
  });

  test(`${name} gets their own My Workspace`, async (t) => {
    const api = await startApi();
    t.after(api.close);
    const user = await create();

    const res = await api.requestAs(user, "/api/workspaces");

    assert.equal(res.status, 200);
    const workspaces = await res.json();
    assert.equal(workspaces.length, 1);
    assert.equal(workspaces[0].name, "My Workspace");
    assert.equal(workspaces[0].owner_user_id, user.id);
  });
}

test("anonymous sign-in creates a Demo Visitor named Guest", async () => {
  const user = await createAnonymousUser();

  // No API exposes the caller's own profile yet, so read the trigger's row directly.
  const { data: appUser } = await adminClient()
    .from("app_user")
    .select("name, email")
    .eq("id", user.id)
    .single();
  assert.deepEqual(appUser, { name: "Guest", email: null });
});
