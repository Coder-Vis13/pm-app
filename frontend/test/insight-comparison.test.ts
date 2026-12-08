import { test } from "node:test";
import assert from "node:assert/strict";
import {
  compareWithBaseline,
  formatComparisonContext,
} from "../src/lib/insight-comparison.ts";
import type { InsightType } from "../src/data/project-overview/formatters.ts";

// IC-4: each Insight card compares one measure with the Project's Baseline for it.

/** The comparison panel read left to right. */
function formatBaselineComparison(type: InsightType, metrics: Record<string, unknown>) {
  const found = compareWithBaseline(type, metrics);
  return found && `${found.value} ${found.label} | ${found.typicalLabel} ${found.typical}`;
}

/** The sentence beside the comparison. */
function context(type: InsightType, metrics: Record<string, unknown>) {
  return formatComparisonContext(type, metrics, compareWithBaseline(type, metrics)!);
}

test("a Waiting Insight compares its Idle time with the typical one, in working days", () => {
  const line = formatBaselineComparison("waiting", {
    idleHours: 370.9,
    idleSegmentCount: 1,
    currentIdleHours: 370.9,
    baselines: { idleHours: 5, idleSegmentCount: 1, currentIdleHours: 0 },
  });

  assert.equal(line, "46 working days Idle | Typical here 5 hours");
});

test("a Handoff Insight compares the Unassigned Gap, never the number of Handoffs", () => {
  const metrics = {
    maxGapHours: 240,
    handoffCount: 1,
    statusTransitionDelayHours: 11,
    baselines: { maxGapHours: 0, handoffCount: 0, statusTransitionDelayHours: 12 },
  };

  assert.equal(
    formatBaselineComparison("handoff", metrics),
    "30 working days Unassigned Gap | Typical here None"
  );
  assert.equal(
    formatBaselineComparison("handoff", { ...metrics, handoffCount: 4 }),
    "30 working days Longest Unassigned Gap | Typical here None"
  );
});

test("a Handoff Insight without an Unassigned Gap compares its Status Interval", () => {
  const line = formatBaselineComparison("handoff", {
    maxGapHours: 0,
    handoffCount: 0,
    statusTransitionDelayHours: 72,
    baselines: { maxGapHours: 0, handoffCount: 0, statusTransitionDelayHours: 12 },
  });

  assert.equal(line, "9 working days Average Status Interval | Typical here 2 working days");
});

test("a Focus Insight shows the count the most times its Baseline", () => {
  const baselines = { concurrentInProgress: 2, tasksStarted: 6 };
  const cases = [
    [4, 6, "4 Tasks In Progress | Typical 2"],
    [2, 15, "15 Tasks Started | Typical 6"],
    [1, 1, "1 Task In Progress | Typical 2"],
  ] as const;

  for (const [concurrentInProgress, tasksStarted, expected] of cases) {
    assert.equal(
      formatBaselineComparison("focus", { concurrentInProgress, tasksStarted, baselines }),
      expected
    );
  }
});

test("a count's Baseline can fall halfway between two counts", () => {
  const line = formatBaselineComparison("focus", {
    concurrentInProgress: 5,
    baselines: { concurrentInProgress: 1.5 },
  });

  assert.equal(line, "5 Tasks In Progress | Typical 1.5");
});

test("an Insight stored without Baselines has no line", () => {
  const stored = { idleHours: 46, idleSegmentCount: 1, currentIdleHours: 0, threshold: 0.65 };

  assert.equal(formatBaselineComparison("waiting", stored), null);
  assert.equal(formatBaselineComparison("waiting", {}), null);
  assert.equal(formatBaselineComparison("waiting", { ...stored, baselines: null }), null);
});

test("the sentence gives the facts the comparison doesn't, so no figure is said twice", () => {
  const cases = [
    ["focus", { concurrentInProgress: 4, tasksStarted: 6 }, { concurrentInProgress: 2, tasksStarted: 6 },
      "Has started 6 Tasks in this Project."],
    ["focus", { concurrentInProgress: 4, tasksStarted: 1 }, { concurrentInProgress: 2, tasksStarted: 6 },
      "Has started 1 Task in this Project."],
    ["focus", { concurrentInProgress: 2, tasksStarted: 15 }, { concurrentInProgress: 2, tasksStarted: 6 },
      "Has 2 tasks in progress right now."],
    ["handoff", { handoffCount: 4, maxGapHours: 56 }, { maxGapHours: 0 },
      "Handed off 4 times; this was the longest wait for a new Assignee."],
    ["handoff", { handoffCount: 1, maxGapHours: 240 }, { maxGapHours: 0 },
      "It had no Assignee for this long before being handed off."],
    ["handoff", { handoffCount: 0, statusTransitionDelayHours: 72 }, { statusTransitionDelayHours: 12 },
      "No Handoffs recorded."],
    ["waiting", { idleHours: 369, currentIdleHours: 369, idleSegmentCount: 1 }, { idleHours: 5 },
      "Still Idle, in one unbroken stretch."],
    ["waiting", { idleHours: 46, currentIdleHours: 0, idleSegmentCount: 1 }, { idleHours: 5 },
      "Spent in a single idle period."],
    ["waiting", { idleHours: 75, currentIdleHours: 43, idleSegmentCount: 4 }, { idleHours: 5 },
      "Spread across 4 idle periods; the current one has lasted 5 working days."],
    ["waiting", { idleHours: 46, currentIdleHours: 0, idleSegmentCount: 2 }, { idleHours: 5 },
      "Spread across 2 idle periods."],
  ] as const;

  for (const [type, metrics, baselines, expected] of cases) {
    assert.equal(context(type, { ...metrics, baselines }), expected);
  }
});
