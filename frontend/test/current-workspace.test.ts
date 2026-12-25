import { test } from "node:test";
import assert from "node:assert/strict";
import {
  pickCurrentWorkspace,
  recallWorkspace,
  rememberWorkspace,
  workspaceForAddress,
} from "../src/lib/current-workspace.ts";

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

// Ticket 05: the switcher remembers the choice, per signed-in user.

test("a remembered Workspace the user still belongs to is current", () => {
  const list = [workspace("mine", "u1"), workspace("theirs", "u2")];
  assert.equal(pickCurrentWorkspace(list, "u1", "theirs")?.id, "theirs");
});

test("a remembered Workspace that is no longer listed falls back to the user's own", () => {
  const list = [workspace("theirs", "u2"), workspace("mine", "u1")];
  assert.equal(pickCurrentWorkspace(list, "u1", "gone")?.id, "mine");
});

test("the remembered choice is stored per user and survives a reload", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
  };
  rememberWorkspace(storage, "u1", "theirs");
  assert.equal(recallWorkspace(storage, "u1"), "theirs");
  assert.equal(recallWorkspace(storage, "u2"), null);
});

test("unavailable storage neither throws nor remembers", () => {
  const broken = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("blocked"); },
  };
  rememberWorkspace(broken, "u1", "x");
  assert.equal(recallWorkspace(broken, "u1"), null);
  assert.equal(recallWorkspace(null, "u1"), null);
});

// App polish 01: an address for a Project opens in that Project's Workspace.
const TWO = [
  { id: "own", owner_user_id: "u1" },
  { id: "joined", owner_user_id: "u2" },
] as Parameters<typeof workspaceForAddress>[0];

test("an addressed Project's Workspace wins over the remembered one", () => {
  assert.equal(workspaceForAddress(TWO, "u1", "own", "joined")?.id, "joined");
});

test("with no addressed Workspace, or one the user isn't a Member of, the remembered one stays", () => {
  assert.equal(workspaceForAddress(TWO, "u1", "joined", undefined)?.id, "joined");
  assert.equal(workspaceForAddress(TWO, "u1", "joined", "gone")?.id, "joined");
});
