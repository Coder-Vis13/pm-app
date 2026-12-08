import { test } from "node:test";
import assert from "node:assert/strict";
import { leavesUserBehind } from "../src/lib/user-change.ts";

// Auth ticket 02: cached data belongs to one user, so it must go when they do.

test("one user replaced by another leaves the first behind", () => {
  assert.equal(leavesUserBehind("demo-visitor", "ada"), true);
});

test("signing out leaves the user behind", () => {
  assert.equal(leavesUserBehind("ada", null), true);
});

test("a token refresh for the same user does not", () => {
  assert.equal(leavesUserBehind("ada", "ada"), false);
});

test("signing in from nobody does not", () => {
  assert.equal(leavesUserBehind(null, "ada"), false);
  assert.equal(leavesUserBehind(null, null), false);
});
