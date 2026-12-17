import { test } from "node:test";
import assert from "node:assert/strict";
import { FIXTURE_ANCHOR } from "../src/demo/demoData";
import { seedSteps } from "../src/services/demoSeedService";

// The seeded Atlas Project must read as Healthy whenever the demo is opened.
// Seeding shifts every date by whole weeks, so a Task whose due date falls
// within a week of FIXTURE_ANCHOR is overdue only part of each week, and the
// number of overdue Tasks (and with it the Project's Health) would change with
// the day. This checks the seed itself at every hour, so it needs no real
// clock and can't pass or fail depending on the day the suite runs.

const HOUR_MS = 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * HOUR_MS;
/** What the Health baseline expects: 5 Overdue Attention Items (ticket 24). */
const OVERDUE_TASKS = 5;

function countOverdueAt(now: Date): number {
  const seed = seedSteps.buildAtlasSeed("00000000-0000-0000-0000-000000000000", "11111111-0000-0000-0000-000000000000", now);
  return [...seed.parentTasks, ...seed.subtasks].filter(
    (task) =>
      task.status !== "done" &&
      task.deleted_at === null &&
      task.due_date !== null &&
      Date.parse(task.due_date) < now.getTime()
  ).length;
}

test("the seeded Project has the same number of overdue Tasks at every hour of the week", () => {
  const start = FIXTURE_ANCHOR.getTime() + 11 * WEEK_MS;
  const counts = new Map<number, string>();

  // Three weeks, so every whole-week step of the date shift is crossed.
  for (let hour = 0; hour < 3 * 7 * 24; hour++) {
    const now = new Date(start + hour * HOUR_MS);
    counts.set(countOverdueAt(now), now.toISOString());
  }

  assert.deepEqual([...counts.keys()], [OVERDUE_TASKS], `overdue counts seen: ${[...counts].map(([n, at]) => `${n} (e.g. ${at})`).join(", ")}`);
});
