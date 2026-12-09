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
  const rows = workspaceMemberRows(
    [
      member("u1", "Olive", "olive@example.com", "admin", true),
      member("u2", "Ben", "ben@example.com", "viewer"),
    ],
    null
  );

  assert.deepEqual(rows, [
    {
      key: "row-u1",
      userId: "u1",
      name: "Olive",
      email: "olive@example.com",
      role: "admin",
      isOwner: true,
      isCurrentUser: false,
      canChangeRole: false,
      canRemove: false,
      canLeave: false,
    },
    {
      key: "row-u2",
      userId: "u2",
      name: "Ben",
      email: "ben@example.com",
      role: "viewer",
      isOwner: false,
      isCurrentUser: false,
      canChangeRole: false,
      canRemove: false,
      canLeave: false,
    },
  ]);
});

test("the row for the signed-in user is marked as theirs", () => {
  const rows = workspaceMemberRows(
    [
      member("u1", "Olive", "olive@example.com", "admin", true),
      member("u2", "Ben", "ben@example.com", "viewer"),
    ],
    "u2"
  );

  assert.deepEqual(
    rows.map((row) => [row.name, row.isCurrentUser]),
    [
      ["Olive", false],
      ["Ben", true],
    ]
  );
});

test("the Workspace Owner comes first, then the other Members by name", () => {
  const rows = workspaceMemberRows([
    member("u1", "Mateo", "mateo@example.com", "editor"),
    member("u2", "Zoe", "zoe@example.com", "admin", true),
    member("u3", "anna", "anna@example.com", "viewer"),
  ], null);

  assert.deepEqual(
    rows.map((row) => row.name),
    ["Zoe", "anna", "Mateo"]
  );
});

test("a Member with no email, such as a Demo Visitor, shows none", () => {
  const [row] = workspaceMemberRows([member("u1", "Guest", null, "admin", true)], null);

  assert.equal(row.email, null);
});

// Membership & Roles ticket 03: a Workspace Admin can change every Member's
// Workspace Role except the Workspace Owner's; everyone else sees Roles read-only.

test("a Workspace Admin can change every Member's Role except the Workspace Owner's", () => {
  const rows = workspaceMemberRows(
    [
      member("u1", "Olive", "olive@example.com", "admin", true),
      member("u2", "Ada", "ada@example.com", "admin"),
      member("u3", "Ben", "ben@example.com", "viewer"),
    ],
    "u2"
  );

  assert.deepEqual(
    rows.map((row) => [row.name, row.canChangeRole]),
    [
      ["Olive", false],
      ["Ada", true],
      ["Ben", true],
    ]
  );
});

test("the Workspace Owner can change everyone's Role but their own", () => {
  const rows = workspaceMemberRows(
    [
      member("u1", "Olive", "olive@example.com", "admin", true),
      member("u2", "Ben", "ben@example.com", "viewer"),
    ],
    "u1"
  );

  assert.deepEqual(
    rows.map((row) => [row.name, row.canChangeRole]),
    [
      ["Olive", false],
      ["Ben", true],
    ]
  );
});

for (const [role, roleName] of [["editor", "Editor"], ["viewer", "Viewer"]] as const) {
  test(`a Workspace ${roleName} can't change anyone's Role`, () => {
    const rows = workspaceMemberRows(
      [
        member("u1", "Olive", "olive@example.com", "admin", true),
        member("u2", "Ed", "ed@example.com", role),
        member("u3", "Ben", "ben@example.com", "viewer"),
      ],
      "u2"
    );

    assert.deepEqual(
      rows.map((row) => row.canChangeRole),
      [false, false, false]
    );
  });
}

// Membership & Roles ticket 04: a Workspace Admin removes Members, except the
// Owner and themselves; every Member but the Owner can leave.

test("a Workspace Admin can remove everyone except the Workspace Owner and themselves, and can leave", () => {
  const rows = workspaceMemberRows(
    [
      member("u1", "Olive", "olive@example.com", "admin", true),
      member("u2", "Ada", "ada@example.com", "admin"),
      member("u3", "Ben", "ben@example.com", "viewer"),
    ],
    "u2"
  );

  assert.deepEqual(
    rows.map((row) => [row.name, row.canRemove, row.canLeave]),
    [
      ["Olive", false, false],
      ["Ada", false, true],
      ["Ben", true, false],
    ]
  );
});

test("the Workspace Owner can remove others but can't leave", () => {
  const rows = workspaceMemberRows(
    [
      member("u1", "Olive", "olive@example.com", "admin", true),
      member("u2", "Ben", "ben@example.com", "viewer"),
    ],
    "u1"
  );

  assert.deepEqual(
    rows.map((row) => [row.name, row.canRemove, row.canLeave]),
    [
      ["Olive", false, false],
      ["Ben", true, false],
    ]
  );
});

for (const [role, roleName] of [["editor", "Editor"], ["viewer", "Viewer"]] as const) {
  test(`a Workspace ${roleName} can leave but can't remove anyone`, () => {
    const rows = workspaceMemberRows(
      [
        member("u1", "Olive", "olive@example.com", "admin", true),
        member("u2", "Ed", "ed@example.com", role),
        member("u3", "Ben", "ben@example.com", "viewer"),
      ],
      "u2"
    );

    assert.deepEqual(
      rows.map((row) => [row.name, row.canRemove, row.canLeave]),
      [
        ["Olive", false, false],
        ["Ben", false, false],
        ["Ed", false, true],
      ]
    );
  });
}
