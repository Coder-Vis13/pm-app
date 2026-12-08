import { test } from "node:test";
import assert from "node:assert/strict";
import { insightEvidence } from "../src/lib/insight-evidence.ts";
import type { InsightType } from "../src/data/project-overview/formatters.ts";

// IC-5: "See the evidence" says how an Insight was found and sets each of its
// measures against the Project's Baseline.

const FOREST = {
  method: "isolation_forest",
  sampleSize: 18,
  threshold: 0.65,
  idleHours: 46,
  baselines: { idleHours: 5 },
};

test("an Isolation Forest Insight names the model, its sample, score and cutoff", () => {
  assert.equal(
    insightEvidence("waiting", FOREST, 0.7123)?.sentence,
    "Found by an Isolation Forest model trained on 18 of this Project's Tasks." +
      " Its score of 0.71 is above the 0.65 cutoff for flagging."
  );
});

test("an IQR Insight names the outlier test and what it compared, without a score", () => {
  const iqr = { method: "iqr", sampleSize: 5, threshold: 0.5 };
  const focus = { ...iqr, tasksStarted: 9, baselines: { tasksStarted: 3 } };
  const handoff = { ...iqr, sampleSize: 12, handoffCount: 3, baselines: { handoffCount: 0 } };

  assert.equal(
    insightEvidence("focus", focus, 0.8)?.sentence,
    "Found by an outlier test (IQR) comparing 5 of this Project's Members."
  );
  assert.equal(
    insightEvidence("handoff", handoff, 1)?.sentence,
    "Found by an outlier test (IQR) comparing 12 of this Project's Tasks."
  );
});

test("a score just above the cutoff shows enough decimals to differ from it", () => {
  assert.match(
    insightEvidence("waiting", FOREST, 0.652)!.sentence,
    /Its score of 0\.652 is above the 0\.650 cutoff for flagging\.$/
  );
  assert.match(
    insightEvidence("waiting", FOREST, 0.65004)!.sentence,
    /Its score of 0\.65004 is above the 0\.65000 cutoff for flagging\.$/
  );
});

test("a score equal to the cutoff is at it, not above it", () => {
  // Isolation Forest flags at or above the cutoff.
  assert.match(
    insightEvidence("waiting", FOREST, 0.65)!.sentence,
    /Its score of 0\.65 is at the 0\.65 cutoff for flagging\.$/
  );
});

/** Each bar pair read as "measure: this figure (width) vs typical (width)". */
function bars(type: InsightType, metrics: Record<string, unknown>) {
  const evidence = insightEvidence(type, { ...FOREST, ...metrics }, 0.7)!;
  return evidence.barPairs.map(
    ({ label, subject, typical }) =>
      `${label}: ${subject.value} (${subject.percent}) vs ${typical.value} (${typical.percent})`
  );
}

test("a Waiting Insight has a bar pair for each of its measures, scaled to the larger", () => {
  const metrics = {
    idleHours: 80,
    idleSegmentCount: 1,
    currentIdleHours: 0,
    baselines: { idleHours: 20, idleSegmentCount: 2, currentIdleHours: 0 },
  };

  assert.deepEqual(bars("waiting", metrics), [
    "Idle Time: 10 working days (100) vs 3 working days (25)",
    "Idle periods: 1 (50) vs 2 (100)",
    "Current idle period: None (0) vs None (0)",
  ]);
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
      statusTransitionDelayHours: 16,
    },
  };

  assert.deepEqual(bars("handoff", metrics), [
    "Longest Unassigned Gap: 1 working day (100) vs None (0)",
    "Average Unassigned Gap: 4 hours (100) vs None (0)",
    "Handoffs: 3 (100) vs 0 (0)",
    "Average Status Interval: 2 working days (100) vs 2 working days (100)",
  ]);
});

test("a Focus Insight compares a Member's counts", () => {
  const metrics = {
    concurrentInProgress: 4,
    tasksStarted: 6,
    baselines: { concurrentInProgress: 1.5, tasksStarted: 6 },
  };
  const evidence = insightEvidence("focus", { ...FOREST, ...metrics }, 0.7)!;

  assert.equal(evidence.subjectLabel, "This Member");
  assert.equal(evidence.typicalLabel, "Typical");
  assert.deepEqual(bars("focus", metrics), [
    "Tasks In Progress: 4 (100) vs 1.5 (38)",
    "Tasks Started: 6 (100) vs 6 (100)",
  ]);
});

test("a Task's Insight is set against what is typical here", () => {
  const evidence = insightEvidence("waiting", FOREST, 0.7)!;

  assert.equal(evidence.subjectLabel, "This Task");
  assert.equal(evidence.typicalLabel, "Typical here");
});

test("a tiny value beside a large one still shows a bar", () => {
  const [pair] = bars("waiting", { idleHours: 800, baselines: { idleHours: 1 } });

  assert.equal(pair, "Idle Time: 100 working days (100) vs 1 hour (2)");
});

test("an Insight stored without its method or Baselines has no evidence", () => {
  const { method, sampleSize, baselines, ...old } = FOREST;

  assert.equal(insightEvidence("waiting", old, 0.7), null);
  assert.equal(insightEvidence("waiting", { ...old, method, sampleSize }, 0.7), null);
  assert.equal(insightEvidence("waiting", { ...old, baselines }, 0.7), null);
  assert.equal(insightEvidence("waiting", {}, null), null);
});
