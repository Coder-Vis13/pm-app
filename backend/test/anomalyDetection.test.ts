import { test } from "node:test";
import assert from "node:assert/strict";
import { IsolationForest } from "isolation-forest";
import { detectWaitingAnomalies } from "../src/services/anomalyDetectionService";
import type { AnomalyDetectionResult, WaitingMetrics } from "../src/types/database";

// IC-10: identical data gives identical Insights.

/** Enough Tasks with Idle Time for Isolation Forest, spread from ordinary to unusual. */
const rows: WaitingMetrics[] = Array.from({ length: 30 }, (_, i) => ({
  taskId: `task-${i}`,
  idleHours: i < 26 ? 2 + (i % 7) : 20 * (i - 24),
  idleSegmentCount: 1 + (i % 3),
  currentIdleHours: i % 5 === 0 ? 4 : 0,
}));

/** Each Task's result, in an order that doesn't depend on the input's. */
function byTask(results: AnomalyDetectionResult[]) {
  return results
    .map(({ entityId, score, isAnomaly }) => ({ entityId, score, isAnomaly }))
    .sort((a, b) => a.entityId.localeCompare(b.entityId));
}

test("repeated runs on the same data give the same scores and flags", () => {
  const first = byTask(detectWaitingAnomalies(rows));

  for (let run = 0; run < 5; run++) {
    assert.deepEqual(byTask(detectWaitingAnomalies(rows)), first);
  }
});

// The current library happens to ignore row order when building its trees, so the
// scores alone can't show this: also check what the model is actually given.
test("the order the rows arrive in changes neither the model's input nor any result", (t) => {
  const fit = t.mock.method(IsolationForest.prototype, "fit");
  const expected = byTask(detectWaitingAnomalies(rows));

  assert.deepEqual(byTask(detectWaitingAnomalies([...rows].reverse())), expected);

  const [first, reversed] = fit.mock.calls.map((call) => call.arguments[0]);
  assert.deepEqual(reversed, first);
});

test("Math.random is restored after a run, including when the model throws", (t) => {
  const original = Math.random;

  detectWaitingAnomalies(rows);
  assert.equal(Math.random, original);

  t.mock.method(IsolationForest.prototype, "fit", () => {
    throw new Error("model failed");
  });
  assert.throws(() => detectWaitingAnomalies(rows), /model failed/);
  assert.equal(Math.random, original);
});

// IC-5: each result says which method judged it and how many rows it was compared with.

test("with 15 or more rows with evidence, each result reports Isolation Forest and the sample size", () => {
  const results = detectWaitingAnomalies(rows);

  assert.deepEqual(
    [...new Set(results.map((result) => `${result.method} of ${result.sampleSize}`))],
    ["isolation_forest of 30"]
  );
});

test("with fewer rows, each compared result reports IQR; a row with no evidence was not compared", () => {
  const neverIdle = { taskId: "never-idle", idleHours: 0, idleSegmentCount: 0, currentIdleHours: 0 };

  const results = detectWaitingAnomalies([...rows.slice(0, 4), neverIdle]);

  assert.deepEqual(
    results.map((result) => [result.entityId, result.method, result.sampleSize]),
    [
      ["task-0", "iqr", 4],
      ["task-1", "iqr", 4],
      ["task-2", "iqr", 4],
      ["task-3", "iqr", 4],
      ["never-idle", null, 4],
    ]
  );
});
