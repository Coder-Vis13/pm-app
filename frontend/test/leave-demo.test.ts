import { test } from "node:test";
import assert from "node:assert/strict";
import { END_DEMO_STATE, shouldEndDemo } from "../src/lib/leave-demo.ts";

// Auth ticket 04: choosing Sign up, Sign in or Create account as a Demo Visitor
// ends the demo; merely visiting an auth page doesn't.

const demoVisitor = { user: { is_anonymous: true } };

test("a Demo Visitor who chose to leave the demo is signed out", () => {
  assert.equal(shouldEndDemo(END_DEMO_STATE, demoVisitor), true);
});

test("visiting an auth page directly keeps the demo", () => {
  assert.equal(shouldEndDemo(null, demoVisitor), false);
  assert.equal(shouldEndDemo({}, demoVisitor), false);
});

test("a registered user is never signed out this way", () => {
  assert.equal(shouldEndDemo(END_DEMO_STATE, { user: { is_anonymous: false } }), false);
});

test("with no session there is nothing to end", () => {
  assert.equal(shouldEndDemo(END_DEMO_STATE, null), false);
});
