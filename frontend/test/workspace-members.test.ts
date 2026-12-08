import { test } from "node:test";
import assert from "node:assert/strict";
import { workspaceMemberRows } from "../src/lib/workspace-members.ts";
import type { RoleType } from "../src/types/database.ts";

// Membership & Roles ticket 02: Workspace settings → Members lists every
// Member's name, email and Workspace Role, with the Workspace Owner marked.

function member(
  userId: string,
  name: string,
  email: string | null,
  role: RoleType,
  isOwner = false
) {
  return {
    id: `row-${userId}`,
    workspace_id: "w1",
    user_id: userId,
    role,
    is_owner: isOwner,
    app_user: { id: userId, name, email, job_role_id: null },
  };
}

test("each row shows the Member's name, email and Workspace Role, and marks the Workspace Owner", () => {
  const rows = workspaceMemberRows([
    member("u1", "Olive", "olive@example.com", "admin", true),
    member("u2", "Ben", "ben@example.com", "viewer"),
  ]);

  assert.deepEqual(rows, [
    { key: "row-u1", name: "Olive", email: "olive@example.com", role: "Admin", isOwner: true },
    { key: "row-u2", name: "Ben", email: "ben@example.com", role: "Viewer", isOwner: false },
  ]);
});

test("the Workspace Owner comes first, then the other Members by name", () => {
  const rows = workspaceMemberRows([
    member("u1", "Mateo", "mateo@example.com", "editor"),
    member("u2", "Zoe", "zoe@example.com", "admin", true),
    member("u3", "anna", "anna@example.com", "viewer"),
  ]);

  assert.deepEqual(
    rows.map((row) => row.name),
    ["Zoe", "anna", "Mateo"]
  );
});

test("a Member with no email, such as a Demo Visitor, shows none", () => {
  const [row] = workspaceMemberRows([member("u1", "Guest", null, "admin", true)]);

  assert.equal(row.email, null);
});
