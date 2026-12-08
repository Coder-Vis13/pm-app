import { test } from "node:test";
import assert from "node:assert/strict";
import { isAnonymousSession, isRegisteredSession } from "../src/lib/session-kind.ts";

// Auth ticket 02: only a registered user's session skips `/`, `/login` and
// `/signup`; a Demo Visitor still gets the landing page.

test("a signed-in account is a registered session", () => {
  assert.equal(isRegisteredSession({ user: { is_anonymous: false } }), true);
  assert.equal(isRegisteredSession({ user: {} }), true);
});

test("a Demo Visitor's session is anonymous, not registered", () => {
  const session = { user: { is_anonymous: true } };

  assert.equal(isAnonymousSession(session), true);
  assert.equal(isRegisteredSession(session), false);
});

test("no session is neither", () => {
  assert.equal(isAnonymousSession(null), false);
  assert.equal(isRegisteredSession(null), false);
});
