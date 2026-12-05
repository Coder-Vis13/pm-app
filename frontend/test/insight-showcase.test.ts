import { test } from "node:test";
import assert from "node:assert/strict";
import atlas from "../src/data/landing/atlas-insights.json" with { type: "json" };
import { buildInsightShowcase, type AtlasSnapshot } from "../src/lib/insight-showcase.ts";

// Ticket 16 (revision 2): the landing page's Insights come from a snapshot of
// the real pipeline's output on Atlas Mobile Launch (checked against the
// pipeline by backend/test/landing-insights.test.ts). These tests cover how
// the page turns that snapshot into what it shows.

const snapshot = atlas as AtlasSnapshot;

const withIdle = (idleHoursAtLeast: number): AtlasSnapshot => ({
  ...snapshot,
  waiting: { ...snapshot.waiting, idleHoursAtLeast },
});

test("Idle Time that is still running is shown as a floor, rounded down to the ten", () => {
  assert.equal(buildInsightShowcase(snapshot).waiting.figure, "350+");
  assert.equal(buildInsightShowcase(withIdle(359)).waiting.figure, "350+");
  assert.equal(buildInsightShowcase(withIdle(360)).waiting.figure, "360+");
});

test("the Unassigned Gap reads in Working Hours and in 8-hour working days", () => {
  const { handoff } = buildInsightShowcase(snapshot);
  assert.equal(handoff.figure, "296");
  assert.equal(handoff.workingDays, 37);
});

// Worked by hand: the Status lane is 8 + 136 + 352 = 496 Working Hours. To Do
// (1.6%) is raised to the 4% minimum, and In Progress and Blocked split the
// other 96% in proportion to 136 : 352.
test("the Status lane is drawn to scale, with short stretches kept visible", () => {
  const lane = buildInsightShowcase(snapshot).statusLane;
  assert.deepEqual(
    lane.map(({ label, hours, share }) => [label, hours, share]),
    [
      ["To do", "8h", 4],
      ["In progress", "136h", 26.8],
      ["Blocked", "352h+", 69.2],
    ],
  );
});

// Worked by hand: 8 + 8 + 296 + 184 = 496 Working Hours, the same span as the
// Status lane. The two 8-hour stretches take 4% each; the Unassigned Gap and
// Priya split the other 92% in proportion to 296 : 184.
test("the Assignee lane names each Assignee and marks the Unassigned Gap", () => {
  const lane = buildInsightShowcase(snapshot).assigneeLane;
  assert.deepEqual(
    lane.map(({ label, kind, hours, share }) => [label, kind, hours, share]),
    [
      ["No Assignee yet", "none", "8h", 4],
      ["Mateo Silva", "assignee", "8h", 4],
      ["Unassigned Gap", "gap", "296h", 56.7],
      ["Priya Nair", "assignee", "184h+", 35.3],
    ],
  );
});

test("the idle periods read as a phrase", () => {
  assert.equal(buildInsightShowcase(snapshot).waiting.idlePeriods, "one idle period");
  const twice = { ...snapshot, waiting: { ...snapshot.waiting, idlePeriods: 2 } };
  assert.equal(buildInsightShowcase(twice).waiting.idlePeriods, "2 idle periods");
});

// On Atlas only Tasks Started crosses the Project's upper fence (11 against a
// fence of 6); 5 In Progress Tasks stays under its fence of 6. The big number
// is the unusual metric; the other is a plain aside.
test("the Focus panel leads with the metric that made the Member stand out", () => {
  assert.deepEqual(buildInsightShowcase(snapshot).focus, {
    figure: "11",
    unit: "Tasks Started",
    aside: "5 In Progress Tasks at once",
  });
  const byInProgress: AtlasSnapshot = {
    ...snapshot,
    focus: { ...snapshot.focus, unusual: "inProgress" },
  };
  assert.deepEqual(buildInsightShowcase(byInProgress).focus, {
    figure: "5",
    unit: "In Progress Tasks at once",
    aside: "11 Tasks Started",
  });
});
