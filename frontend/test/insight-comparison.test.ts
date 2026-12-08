import { test } from "node:test";
import assert from "node:assert/strict";
import { formatBaselineComparison } from "../src/lib/insight-comparison.ts";

// IC-4: each Insight card compares one measure with the Project's Baseline for it.

test("a Waiting Insight compares its Idle hours with the typical ones", () => {
  const line = formatBaselineComparison("waiting", {
    idleHours: 46,
    idleSegmentCount: 1,
    currentIdleHours: 0,
    baselines: { idleHours: 6, idleSegmentCount: 1, currentIdleHours: 0 },
  });

  assert.equal(line, "Idle 46 h · typical here: 6 h");
});

test("a Focus Insight compares its In Progress Tasks with the typical number", () => {
  const line = formatBaselineComparison("focus", {
    concurrentInProgress: 5,
    tasksStarted: 6,
    baselines: { concurrentInProgress: 2, tasksStarted: 4 },
  });

  assert.equal(line, "5 Tasks In Progress · typical: 2");
});

test("the measure shown is the one the most times its Baseline, not the one furthest in amount", () => {
  // 40 h is 2 times its Baseline of 20 h; 3 idle periods are 3 times their Baseline of 1.
  const line = formatBaselineComparison("waiting", {
    idleHours: 40,
    idleSegmentCount: 3,
    currentIdleHours: 0,
    baselines: { idleHours: 20, idleSegmentCount: 1, currentIdleHours: 0 },
  });

  assert.equal(line, "Idle 3 times · typical here: 1");
});

test("a positive value over a Baseline of 0 counts as furthest above", () => {
  const line = formatBaselineComparison("waiting", {
    idleHours: 600,
    idleSegmentCount: 9,
    currentIdleHours: 4,
    baselines: { idleHours: 6, idleSegmentCount: 1, currentIdleHours: 0 },
  });

  assert.equal(line, "Currently Idle 4 h · typical here: 0 h");
});

test("hours are rounded to whole hours", () => {
  const line = formatBaselineComparison("waiting", {
    idleHours: 45.6,
    idleSegmentCount: 1,
    currentIdleHours: 0,
    baselines: { idleHours: 5.5, idleSegmentCount: 1, currentIdleHours: 0 },
  });

  assert.equal(line, "Idle 46 h · typical here: 6 h");
});

test("a positive value that rounds to 0 h is still compared, and reads under 1 h", () => {
  const overZero = formatBaselineComparison("waiting", {
    idleHours: 45.6,
    currentIdleHours: 0.2,
    baselines: { idleHours: 5.5, currentIdleHours: 0 },
  });
  const onlySlivers = formatBaselineComparison("handoff", {
    handoffCount: 0,
    statusTransitionDelayHours: 0.3,
    baselines: { handoffCount: 0, statusTransitionDelayHours: 0.1 },
  });

  assert.equal(overZero, "Currently Idle under 1 h · typical here: 0 h");
  assert.equal(onlySlivers, "Average Status Interval under 1 h · typical here: under 1 h");
});

// Each measure on its own: every other value is 0, so it can't be chosen.
test("each measure is worded in plain language with glossary terms", () => {
  const cases = [
    ["waiting", "idleHours", 8, "Idle 8 h · typical here: 2 h"],
    ["waiting", "currentIdleHours", 8, "Currently Idle 8 h · typical here: 2 h"],
    ["waiting", "idleSegmentCount", 1, "Idle 1 time · typical here: 2"],
    ["handoff", "handoffCount", 3, "3 Handoffs · typical here: 2"],
    ["handoff", "handoffCount", 1, "1 Handoff · typical here: 2"],
    ["handoff", "maxGapHours", 8, "Longest Unassigned Gap 8 h · typical here: 2 h"],
    ["handoff", "averageGapHours", 8, "Average Unassigned Gap 8 h · typical here: 2 h"],
    ["handoff", "statusTransitionDelayHours", 8, "Average Status Interval 8 h · typical here: 2 h"],
    ["focus", "concurrentInProgress", 1, "1 Task In Progress · typical: 2"],
    ["focus", "tasksStarted", 9, "9 Tasks Started · typical: 2"],
    ["focus", "tasksStarted", 1, "1 Task Started · typical: 2"],
  ] as const;

  for (const [type, key, value, expected] of cases) {
    assert.equal(formatBaselineComparison(type, { [key]: value, baselines: { [key]: 2 } }), expected);
  }
});

test("a count's Baseline can fall halfway between two counts", () => {
  const line = formatBaselineComparison("focus", {
    concurrentInProgress: 5,
    baselines: { concurrentInProgress: 1.5 },
  });

  assert.equal(line, "5 Tasks In Progress · typical: 1.5");
});

test("an Insight stored without Baselines has no line", () => {
  const stored = { idleHours: 46, idleSegmentCount: 1, currentIdleHours: 0, threshold: 0.65 };

  assert.equal(formatBaselineComparison("waiting", stored), null);
  assert.equal(formatBaselineComparison("waiting", {}), null);
  assert.equal(formatBaselineComparison("waiting", { ...stored, baselines: null }), null);
});
