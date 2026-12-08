import type {
  AssigneeEvent,
  StatusTimeline,
  StatusType,
} from "../types/database.ts";
import { formatDurationWords } from "./duration.ts";
import { STATUS_LABELS } from "./task-format.ts";
import { workingHoursBetween } from "./working-hours.ts";

/** One stretch of the strip: the Task in one Status. */
export interface StripSegment {
  status: StatusType;
  label: string;
  /** Null once the Task is Done: that is where it ended up, not a stretch of time. */
  duration: string | null;
  /** Its width, as a share of the strip. */
  percent: number;
}

/** An Unassigned Gap, placed on the strip. */
export interface StripGap {
  startAt: string;
  duration: string;
  /** Where it starts, as a share of the strip. */
  offset: number;
  /** Its width, as a share of the strip. */
  percent: number;
}

export interface StatusStrip {
  startAt: string;
  /** Now, or when the Task became Done. */
  endAt: string;
  segments: StripSegment[];
  gaps: StripGap[];
}

interface Stretch {
  status: StatusType;
  hours: number;
}

/**
 * A finished Task's life ends when it became Done, so later edits are dropped
 * and that moment takes no time.
 */
function endAtDone(history: StatusTimeline[]): StatusTimeline[] {
  const doneFrom = history.findLastIndex((h) => h.status !== "done") + 1;
  const done = history[doneFrom];
  if (!done) return history;
  return [
    ...history.slice(0, doneFrom),
    { ...done, exitedAt: done.enteredAt, durationHours: 0 },
  ];
}

/** The API gives one stretch per edit; join those that share a Status. */
function joinByStatus(history: StatusTimeline[]): Stretch[] {
  const stretches: Stretch[] = [];
  for (const { status, durationHours } of history) {
    const hours = durationHours ?? 0;
    const previous = stretches.at(-1);
    if (previous?.status === status) previous.hours += hours;
    else stretches.push({ status, hours });
  }
  return stretches;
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
 * A Task's life as one strip (IC-5), from the stretches the history API builds
 * out of its Task History. Widths follow elapsed Working Hours, so they agree
 * with the durations beside them. Null when there is no history.
 */
export function buildStatusStrip(
  history: StatusTimeline[],
  assigneeEvents: AssigneeEvent[],
  now: string
): StatusStrip | null {
  if (history.length === 0) return null;

  const life = endAtDone(history);
  const stretches = joinByStatus(life);
  const total = stretches.reduce((sum, s) => sum + s.hours, 0);
  const startAt = life[0].enteredAt;
  const share = (hours: number) => (total > 0 ? (hours / total) * 100 : 0);

  return {
    startAt,
    gaps: unassignedGaps(assigneeEvents).map(({ from, to }) => {
      const hours = workingHoursBetween(from, to);
      // A change made after the Task was Done falls off the end of the strip.
      const offset = Math.min(100, share(workingHoursBetween(startAt, from)));
      return {
        startAt: from,
        duration: formatDurationWords(hours),
        offset,
        percent: Math.min(100 - offset, share(hours)),
      };
    }),
    endAt: life[life.length - 1].exitedAt ?? now,
    segments: stretches.map(({ status, hours }, index) => ({
      status,
      label: STATUS_LABELS[status],
      duration:
        status === "done" && index === stretches.length - 1
          ? null
          : formatDurationWords(hours),
      // With no Working Hours yet, each stretch gets an equal share.
      percent: total > 0 ? (hours / total) * 100 : 100 / stretches.length,
    })),
  };
}
