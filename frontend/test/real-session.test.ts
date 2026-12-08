import { test } from "node:test";
import assert from "node:assert/strict";
import { isRealSession } from "../src/lib/real-session.ts";

// Auth ticket 02: only a real (non-anonymous) session skips `/`, `/login` and
// `/signup`; a Demo Visitor still gets the landing page.

test("a signed-in account is a real session", () => {
  assert.equal(isRealSession({ user: { is_anonymous: false } }), true);
  assert.equal(isRealSession({ user: {} }), true);
});

test("a Demo Visitor's anonymous session is not", () => {
  assert.equal(isRealSession({ user: { is_anonymous: true } }), false);
});

test("no session is not", () => {
  assert.equal(isRealSession(null), false);
});
