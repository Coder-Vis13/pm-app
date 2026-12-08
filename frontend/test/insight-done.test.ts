import { test } from "node:test";
import assert from "node:assert/strict";
import { isAboutDoneTask } from "../src/lib/insight-done.ts";

// IC-11: a Waiting or Handoff Insight about a Done Task is marked "Done".
// A Focus Insight is about a Member, so it never is.

test("a Waiting or Handoff Insight about a Done Task is marked", () => {
  for (const insight_type of ["waiting", "handoff"]) {
    assert.equal(
      isAboutDoneTask({ insight_type, entity_type: "task", entity_status: "done" }),
      true,
      insight_type,
    );
  }
});

test("an Insight about an unfinished Task is not marked", () => {
  for (const entity_status of ["to_do", "in_progress", "waiting", "blocked"] as const) {
    assert.equal(
      isAboutDoneTask({ insight_type: "waiting", entity_type: "task", entity_status }),
      false,
      entity_status,
    );
  }
});

test("a Focus Insight is not marked", () => {
  assert.equal(
    isAboutDoneTask({ insight_type: "focus", entity_type: "user", entity_status: null }),
    false,
  );
});
