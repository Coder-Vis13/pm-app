import { test } from "node:test";
import assert from "node:assert/strict";
import atlas from "../src/data/landing/atlas-insights.json" with { type: "json" };
import { atlasTaskInsights, type AtlasSnapshot } from "../src/lib/insight-showcase.ts";

// Ticket 16: the hero shows the Atlas Task's real Insights through the
// overview's own card formatter. The snapshot is checked against the pipeline
// by backend/test/landing-insights.test.ts; this covers turning it back into
// the metrics the API returns.

const snapshot = atlas as AtlasSnapshot;

test("the Waiting Insight carries its open idle period as current Idle Time", () => {
  const [waiting] = atlasTaskInsights(snapshot);
  assert.equal(waiting.insight_type, "waiting");
  assert.deepEqual(waiting.metrics, {
    idleHours: snapshot.waiting.idleHoursAtLeast,
    currentIdleHours: snapshot.waiting.idleHoursAtLeast,
    idleSegmentCount: snapshot.waiting.idlePeriods,
  });
});

test("the Handoff Insight carries its Handoffs and its Unassigned Gap", () => {
  const [, handoff] = atlasTaskInsights(snapshot);
  assert.equal(handoff.insight_type, "handoff");
  assert.deepEqual(handoff.metrics, {
    handoffCount: snapshot.handoff.handoffs,
    maxGapHours: snapshot.handoff.unassignedGapHours,
  });
});

test("both are Task Insights, so the cards name the Task", () => {
  for (const insight of atlasTaskInsights(snapshot)) {
    assert.equal(insight.entity_type, "task");
  }
});
