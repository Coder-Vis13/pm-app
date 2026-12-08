import { test } from "node:test";
import assert from "node:assert/strict";
import { formatFocusExplanation } from "../src/lib/focus-explanation.ts";

// IC-12: Tasks Started has no time limit, so the Focus card never says
// "recently".

test("both counts, plural", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 5, tasksStarted: 9 }),
    "Has 5 tasks in progress and has worked on 9 tasks while they were in progress.",
  );
});

test("both counts, singular", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 1, tasksStarted: 1 }),
    "Has 1 task in progress and has worked on 1 task while it was in progress.",
  );
});

test("only Tasks Started", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 0, tasksStarted: 9 }),
    "Has worked on 9 tasks while they were in progress.",
  );
  assert.equal(
    formatFocusExplanation({ tasksStarted: 1 }),
    "Has worked on 1 task while it was in progress.",
  );
});

// These two never mentioned a time limit, so their wording is unchanged.
test("only In Progress Tasks", () => {
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 5, tasksStarted: 0 }),
    "Currently has 5 tasks in progress at the same time.",
  );
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 1 }),
    "Currently has 1 task in progress at the same time.",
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
    "Has 1 task in progress and has worked on 9 tasks while they were in progress.",
  );
  assert.equal(
    formatFocusExplanation({ concurrentInProgress: 5, tasksStarted: 1 }),
    "Has 5 tasks in progress and has worked on 1 task while it was in progress.",
  );
});
