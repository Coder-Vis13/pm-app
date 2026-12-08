import type {
  AssigneeEvent,
  StatusSegment,
  StatusType,
} from "../types/database.ts";
import { formatDurationWords } from "./duration.ts";
import { STATUS_LABELS } from "./task-format.ts";
import { workingHoursBetween } from "./working-hours.ts";

/** Where something sits on the strip. */
export interface StripSpan {
  /** Where it starts, as a share of the strip. */
  offset: number;
  /** Its width, as a share of the strip. */
  percent: number;
}

/** One segment of the strip: the Task in one Status. */
export interface StripSegment extends StripSpan {
  status: StatusType;
  label: string;
  /** Null once the Task is Done: that is where it ended up, not a length of time. */
  duration: string | null;
}

/** An Unassigned Gap, placed on the strip. */
export interface StripGap extends StripSpan {
  startAt: string;
  duration: string;
}

export interface StatusStrip {
  startAt: string;
  /** Now, or when the Task became Done. */
  endAt: string;
  segments: StripSegment[];
  gaps: StripGap[];
}

interface JoinedSegment {
  status: StatusType;
  hours: number;
}

/**
 * A finished Task's life ends when it became Done, so later edits are dropped
 * and that moment takes no time.
 */
function endAtDone(segments: StatusSegment[]): StatusSegment[] {
  const doneFrom = segments.findLastIndex((s) => s.status !== "done") + 1;
  const done = segments[doneFrom];
  if (!done) return segments;
  return [
    ...segments.slice(0, doneFrom),
    { ...done, exitedAt: done.enteredAt, durationHours: 0 },
  ];
}

/** The API gives one segment per edit; join those that share a Status. */
function joinByStatus(segments: StatusSegment[]): JoinedSegment[] {
  const joined: JoinedSegment[] = [];
  for (const { status, durationHours } of segments) {
    const hours = durationHours ?? 0;
    const previous = joined.at(-1);
    if (previous?.status === status) previous.hours += hours;
    else joined.push({ status, hours });
  }
  return joined;
}

/**
 * When the Task was left with no Assignee until a Handoff gave it a new one.
 * Mirrors the backend's `extractAssigneeHandoffs`: a Task still unassigned, or
 * not yet assigned for the first time, has no gap.
 */
function unassignedGaps(events: AssigneeEvent[]) {
  const gaps: { from: string; to: string }[] = [];
  const assignees = new Set<string>();
  let unassignedSince: string | null = null;
  const inOrder = [...events].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)
  );

  for (const { event_type, user_id, created_at } of inOrder) {
    if (!user_id) continue;
    if (event_type === "assignee_added") {
      if (unassignedSince) gaps.push({ from: unassignedSince, to: created_at });
      assignees.add(user_id);
      unassignedSince = null;
    } else {
      assignees.delete(user_id);
      if (assignees.size === 0) unassignedSince = created_at;
    }
  }

  return gaps;
}

/**
 * A Task's life as one strip (IC-5), from the segments the history API builds
 * out of its Task History. Widths follow elapsed Working Hours, so they agree
 * with the durations beside them. Null when there is no history.
 */
export function buildStatusStrip(
  statusSegments: StatusSegment[],
  assigneeEvents: AssigneeEvent[],
  now: string
): StatusStrip | null {
  if (statusSegments.length === 0) return null;

  const life = endAtDone(statusSegments);
  const joined = joinByStatus(life);
  const total = joined.reduce((sum, s) => sum + s.hours, 0);
  const startAt = life[0].enteredAt;
  const endAt = life[life.length - 1].exitedAt ?? now;
  const share = (hours: number) => (total > 0 ? (hours / total) * 100 : 0);

  let offset = 0;
  const segments = joined.map(({ status, hours }, index) => {
    // With no Working Hours yet, each segment gets an equal share.
    const percent = total > 0 ? share(hours) : 100 / joined.length;
    const segment = {
      status,
      label: STATUS_LABELS[status],
      duration:
        status === "done" && index === joined.length - 1
          ? null
          : formatDurationWords(hours),
      offset,
      percent,
    };
    offset += percent;
    return segment;
  });

  // Only what falls within the strip's dates: a gap opening once the Task is
  // Done is dropped, and one still open then stops there.
  const end = Date.parse(endAt);
  const gaps = unassignedGaps(assigneeEvents)
    .filter(({ from }) => Date.parse(from) < end)
    .map(({ from, to }) => {
      const hours = workingHoursBetween(from, Date.parse(to) < end ? to : endAt);
      const offset = Math.min(100, share(workingHoursBetween(startAt, from)));
      return {
        startAt: from,
        duration: formatDurationWords(hours),
        offset,
        percent: Math.min(100 - offset, share(hours)),
      };
    });

  return { startAt, endAt, segments, gaps };
}
