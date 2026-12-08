import { test } from "node:test";
import assert from "node:assert/strict";
import { insightEvidence } from "../src/lib/insight-evidence.ts";
import type { InsightType } from "../src/data/project-overview/formatters.ts";

// IC-5: "See the evidence" sets an Insight's measures against the Project's
// Baseline: the two most important of those above it (ticket 36).

const WAITING = { idleHours: 46, baselines: { idleHours: 5 } };

/** Each bar pair read as "measure: this figure (width) vs typical (width)". */
function bars(type: InsightType, metrics: Record<string, unknown>) {
  const evidence = insightEvidence(type, { ...WAITING, ...metrics })!;
  return evidence.barPairs.map(
    ({ label, subject, typical }) =>
      `${label}: ${subject.value} (${subject.percent}) vs ${typical.value} (${typical.percent})`
  );
}

test("a Waiting Insight shows its two most important measures above their Baselines, scaled", () => {
  const metrics = {
    idleHours: 80,
    idleSegmentCount: 4,
    currentIdleHours: 40,
    baselines: { idleHours: 20, idleSegmentCount: 2, currentIdleHours: 0 },
  };

  assert.deepEqual(bars("waiting", metrics), [
    "Idle Time: 10 working days (100) vs 3 working days (25)",
    "Current idle period: 5 working days (100) vs None (0)",
  ]);
});

test("a measure at or below its Baseline has no bar pair", () => {
  const metrics = {
    idleHours: 80,
    idleSegmentCount: 1,
    currentIdleHours: 0,
    baselines: { idleHours: 20, idleSegmentCount: 2, currentIdleHours: 0 },
  };

  assert.deepEqual(bars("waiting", metrics), [
    "Idle Time: 10 working days (100) vs 3 working days (25)",
  ]);
});

test("a pair whose two sides read as the same words is not shown", () => {
  // 17 and 15 Working Hours both read "2 working days".
  const metrics = {
    idleHours: 80,
    currentIdleHours: 17,
    baselines: { idleHours: 20, currentIdleHours: 15 },
  };

  assert.deepEqual(bars("waiting", metrics), [
    "Idle Time: 10 working days (100) vs 3 working days (25)",
  ]);
});

test("an Insight whose only higher measure reads the same has no evidence", () => {
  const metrics = { idleHours: 17, baselines: { idleHours: 15 } };

  assert.equal(insightEvidence("waiting", metrics), null);
});

test("an Insight with no measure above its Baseline has no evidence", () => {
  const metrics = {
    concurrentInProgress: 2,
    tasksStarted: 5,
    baselines: { concurrentInProgress: 2, tasksStarted: 6 },
  };

  assert.equal(insightEvidence("focus", metrics), null);
});

test("a Handoff Insight's measures are labelled in glossary terms", () => {
  const metrics = {
    averageGapHours: 4,
    maxGapHours: 8,
    handoffCount: 3,
    statusTransitionDelayHours: 16,
    baselines: {
      averageGapHours: 0,
      maxGapHours: 0,
      handoffCount: 0,
      statusTransitionDelayHours: 8,
    },
  };

  assert.deepEqual(bars("handoff", metrics), [
    "Longest Unassigned Gap: 1 working day (100) vs None (0)",
    "Handoffs: 3 (100) vs 0 (0)",
  ]);
});

test("a less important measure still gives evidence when it is the only one above its Baseline", () => {
  const metrics = {
    maxGapHours: 0,
    handoffCount: 0,
    averageGapHours: 4,
    baselines: { maxGapHours: 0, handoffCount: 0, averageGapHours: 0 },
  };

  assert.deepEqual(bars("handoff", metrics), [
    "Average Unassigned Gap: 4 hours (100) vs None (0)",
  ]);
});

test("a Focus Insight compares a Member's counts", () => {
  const metrics = {
    concurrentInProgress: 4,
    tasksStarted: 9,
    baselines: { concurrentInProgress: 1.5, tasksStarted: 6 },
  };
  const evidence = insightEvidence("focus", { ...WAITING, ...metrics })!;

  assert.equal(evidence.subjectLabel, "This Member");
  assert.equal(evidence.typicalLabel, "Typical");
  assert.deepEqual(bars("focus", metrics), [
    "Tasks In Progress: 4 (100) vs 1.5 (38)",
    "Tasks Started: 9 (100) vs 6 (67)",
  ]);
});

test("a Task's Insight is set against what is typical here", () => {
  const evidence = insightEvidence("waiting", WAITING)!;

  assert.equal(evidence.subjectLabel, "This Task");
  assert.equal(evidence.typicalLabel, "Typical here");
});

test("a tiny value beside a large one still shows a bar", () => {
  const [pair] = bars("waiting", { idleHours: 800, baselines: { idleHours: 1 } });

  assert.equal(pair, "Idle Time: 100 working days (100) vs 1 hour (2)");
});

test("an Insight stored without its Baselines has no evidence", () => {
  assert.equal(insightEvidence("waiting", { idleHours: 46 }), null);
  assert.equal(insightEvidence("waiting", {}), null);
});

test("the evidence names no method, score or cutoff", () => {
  const stored = { ...WAITING, method: "isolation_forest", sampleSize: 18, threshold: 0.65 };

  assert.doesNotMatch(
    JSON.stringify(insightEvidence("waiting", stored)),
    /Isolation|IQR|score|cutoff|0\.65|18/
  );
});
