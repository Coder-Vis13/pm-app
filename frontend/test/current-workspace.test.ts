import { test } from "node:test";
import assert from "node:assert/strict";
import { pickCurrentWorkspace } from "../src/lib/current-workspace.ts";

// Membership & Roles ticket 04: after leaving a Workspace you land in your own.

function workspace(id: string, ownerUserId: string) {
  return { id, name: id, owner_user_id: ownerUserId, created_at: "2026-01-01", role: "admin" as const };
}

test("the signed-in user's own Workspace is current, even when another is listed first", () => {
  const picked = pickCurrentWorkspace([workspace("theirs", "u2"), workspace("mine", "u1")], "u1");
  assert.equal(picked?.id, "mine");
});

test("with no own Workspace, the first listed one is current", () => {
  const picked = pickCurrentWorkspace([workspace("a", "u2"), workspace("b", "u3")], "u1");
  assert.equal(picked?.id, "a");
});

test("with no Workspaces, none is current", () => {
  assert.equal(pickCurrentWorkspace([], "u1"), undefined);
  assert.equal(pickCurrentWorkspace(undefined, null), undefined);
});
