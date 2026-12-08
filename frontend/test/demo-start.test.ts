import { test } from "node:test";
import assert from "node:assert/strict";
import { demoStartLabel, isDemoStarting } from "../src/lib/demo-start.ts";

// Auth ticket 04: the landing page and the auth pages start the demo the same
// way, with the same setting-up and retry wording.

test("before anything happens each page keeps its own wording", () => {
  assert.equal(demoStartLabel("idle", "or try the demo"), "or try the demo");
});

test("setting up lasts until the app opens", () => {
  for (const status of ["settingUp", "awaitingSession"] as const) {
    assert.equal(isDemoStarting(status), true);
    assert.equal(demoStartLabel(status, "or try the demo"), "Setting up your Demo Workspace…");
  }
});

test("a failure offers Retry, which can be pressed", () => {
  assert.equal(demoStartLabel("error", "or try the demo"), "Retry");
  assert.equal(isDemoStarting("error"), false);
  assert.equal(isDemoStarting("idle"), false);
});
