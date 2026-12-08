import { test } from "node:test";
import assert from "node:assert/strict";
import { formatFocusExplanation } from "../src/lib/focus-explanation.ts";

// IC-12: Tasks Started has no time limit, so the Focus card never says
// "recently".

test("both counts, plural", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 5, tasksStarted: 9 }),
    "Has 5 Tasks in progress and has started 9 Tasks in this Project.",
  );
});

test("both counts, singular", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 1, tasksStarted: 1 }),
    "Has 1 Task in progress and has started 1 Task in this Project.",
  );
});

test("only Tasks Started", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 0, tasksStarted: 9 }),
    "Has started 9 Tasks in this Project.",
  );
  assert.equal(
    formatFocusExplanation({ tasksStarted: 1 }),
    "Has started 1 Task in this Project.",
  );
});

// These two never mentioned a time limit, so their wording is unchanged.
test("only In Progress Tasks", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 5, tasksStarted: 0 }),
    "Currently has 5 Tasks in progress at the same time.",
  );
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 1 }),
    "Currently has 1 Task in progress at the same time.",
  );
});

test("neither count", () => {
  assert.equal(
    formatFocusExplanation({}),
    "The workflow history contains active work for this team member.",
  );
});

test("each count takes its own singular or plural", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 1, tasksStarted: 9 }),
    "Has 1 Task in progress and has started 9 Tasks in this Project.",
  );
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 5, tasksStarted: 1 }),
    "Has 5 Tasks in progress and has started 1 Task in this Project.",
  );
});
