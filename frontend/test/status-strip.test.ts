import { test } from "node:test";
import assert from "node:assert/strict";
import { buildStatusStrip } from "../src/lib/status-strip.ts";
import type {
  AssigneeEvent,
  StatusSegment,
  StatusType,
} from "../src/types/database.ts";

// IC-5: the Status timeline is one strip across a Task's life, from its Task History.

/** A time in November 2026; the 2nd is a Monday. */
function at(day: number, hour = 9): string {
  const two = (n: number) => String(n).padStart(2, "0");
  return `2026-11-${two(day)}T${two(hour)}:00:00Z`;
}

/** One segment as the history API returns it. */
function segment(
  status: StatusType,
  from: number,
  to: number | null,
  durationHours: number
): StatusSegment {
  return {
    taskId: "t1",
    status,
    enteredAt: at(from),
    exitedAt: to === null ? null : at(to),
    durationHours,
  };
}

const NOW = at(12);

/** Each segment read as "Status duration (width)". */
function segmentTexts(segments: StatusSegment[]) {
  return buildStatusStrip(segments, [], NOW)!.segments.map(
    ({ label, duration, percent }) => `${label} ${duration} (${percent})`
  );
}

test("each segment is as wide as its share of the elapsed Working Hours", () => {
  const segments = [
    segment("to_do", 2, 3, 8),
    segment("in_progress", 3, 5, 16),
    segment("blocked", 5, null, 40),
  ];

  assert.deepEqual(segmentTexts(segments), [
    "To do 1 working day (12.5)",
    "In progress 2 working days (25)",
    "Blocked 5 working days (62.5)",
  ]);
});

test("edits that leave the Status unchanged don't split its segment", () => {
  const segments = [
    segment("blocked", 2, 3, 8),
    segment("blocked", 3, 4, 8),
    segment("in_progress", 4, null, 16),
  ];

  assert.deepEqual(segmentTexts(segments), [
    "Blocked 2 working days (50)",
    "In progress 2 working days (50)",
  ]);
});

test("a finished Task's strip ends when it became Done, which has no duration", () => {
  // The API closes a Done segment where it opens.
  const segments = [segment("in_progress", 2, 4, 16), segment("done", 4, 4, 0)];
  const strip = buildStatusStrip(segments, [], NOW)!;

  assert.deepEqual(segmentTexts(segments), [
    "In progress 2 working days (100)",
    "Done null (0)",
  ]);
  assert.equal(strip.startAt, at(2));
  assert.equal(strip.endAt, at(4));
});

test("edits made after a Task is Done don't lengthen its strip", () => {
  const segments = [
    segment("in_progress", 2, 4, 16),
    segment("done", 4, 10, 32),
    segment("done", 10, 10, 0),
  ];

  assert.deepEqual(segmentTexts(segments), [
    "In progress 2 working days (100)",
    "Done null (0)",
  ]);
  assert.equal(buildStatusStrip(segments, [], NOW)!.endAt, at(4));
});

test("an unfinished Task's strip runs from its creation up to now", () => {
  const strip = buildStatusStrip([segment("blocked", 3, null, 56)], [], NOW)!;

  assert.equal(strip.startAt, at(3));
  assert.equal(strip.endAt, NOW);
});

test("segments with no Working Hours yet share the strip equally", () => {
  const segments = [segment("to_do", 7, 7, 0), segment("blocked", 7, null, 0)];

  assert.deepEqual(segmentTexts(segments), [
    "To do <1 minute (50)",
    "Blocked <1 minute (50)",
  ]);
});

// Gap marks are placed the same way, so each sits under the Status it happened in.
test("each segment starts where the one before it ends", () => {
  const segments = [
    segment("to_do", 2, 3, 8),
    segment("in_progress", 3, 5, 16),
    segment("blocked", 5, null, 40),
  ];

  assert.deepEqual(
    buildStatusStrip(segments, [], NOW)!.segments.map((s) => s.offset),
    [0, 12.5, 37.5]
  );
});

test("with no Task History there is no strip", () => {
  assert.equal(buildStatusStrip([], [], NOW), null);
});

function event(
  kind: "added" | "removed",
  user: string,
  created_at: string
): AssigneeEvent {
  return {
    id: kind + user + created_at,
    task_id: "t1",
    project_id: "p1",
    user_id: user,
    event_type: `assignee_${kind}`,
    from_value: null,
    to_value: null,
    created_at,
    actor_id: "a",
  };
}

// Two working weeks, Monday 2 to Friday 13: 80 Working Hours.
const FORTNIGHT = [segment("in_progress", 2, null, 80)];

/** Each Unassigned Gap read as "duration (where it starts, width)". */
function gaps(events: AssigneeEvent[]) {
  return buildStatusStrip(FORTNIGHT, events, at(13, 17))!.gaps.map(
    ({ duration, offset, percent }) => `${duration} (${offset}, ${percent})`
  );
}

test("an Unassigned Gap is placed by the Working Hours before and during it", () => {
  // Unassigned from Friday 6 to Tuesday 10: the weekend doesn't count.
  const events = [
    event("added", "ana", at(2)),
    event("removed", "ana", at(6)),
    event("added", "ben", at(10)),
  ];

  assert.deepEqual(gaps(events), ["2 working days (40, 20)"]);
});

test("a Reassignment, or a Task still unassigned, is not an Unassigned Gap", () => {
  const events = [
    event("added", "ana", at(3)),
    event("added", "ben", at(4)),
    event("removed", "ana", at(5)),
    event("removed", "ben", at(10)),
  ];

  assert.deepEqual(gaps(events), []);
});

// In Progress for the first week, then Done on Monday 9: 40 Working Hours.
const FINISHED = [segment("in_progress", 2, 9, 40), segment("done", 9, 9, 0)];

test("an Unassigned Gap opening once the Task is Done is not part of its strip", () => {
  const events = [
    event("added", "ana", at(2)),
    event("removed", "ana", at(10)),
    event("added", "ben", at(11)),
  ];

  assert.deepEqual(buildStatusStrip(FINISHED, events, NOW)!.gaps, []);
});

test("an Unassigned Gap still open when the Task became Done stops there", () => {
  const events = [
    event("added", "ana", at(2)),
    event("removed", "ana", at(5)),
    event("added", "ben", at(11)),
  ];

  assert.deepEqual(buildStatusStrip(FINISHED, events, NOW)!.gaps, [
    { startAt: at(5), duration: "2 working days", offset: 60, percent: 40 },
  ]);
});
