import type { PriorityLevel, StatusType } from "@/types/database";
import { STATUS_LABELS } from "./task-format.ts";

/**
 * The real Insight pipeline's output on the seeded Atlas Mobile Launch
 * Project (src/data/landing/atlas-insights.json), as the landing page uses it
 * (ticket 16). Hours are Working Hours. Values marked `ongoing` are still
 * running in a Demo Workspace, so they are the smallest they get.
 */
export interface AtlasSnapshot {
  project: string;
  task: {
    title: string;
    section: string;
    priority: PriorityLevel;
    status: StatusType;
    assignees: string[];
    overdue: boolean;
  };
  waiting: { idleHoursAtLeast: number; idlePeriods: number; moreIdleThanRestOfProject: boolean };
  handoff: { handoffs: number; unassignedGapHours: number; from: string; to: string };
  /** `unusual`: the Focus metric that crossed the Project's upper fence. */
  focus: { inProgress: number; tasksStarted: number; unusual: "inProgress" | "tasksStarted" };
  statusHistory: { status: StatusType; hours: number; ongoing?: boolean }[];
  assigneeHistory: {
    assignee: string | null;
    hours: number;
    unassignedGap?: boolean;
    ongoing?: boolean;
  }[];
}

/** Working Hours run 09:00 to 17:00 (docs/glossary.md). */
const HOURS_PER_WORKING_DAY = 8;

/** The narrowest a lane segment is drawn, in percent, so short stretches stay visible. */
const MIN_SHARE = 4;

/** One stretch of a Task History lane, `share` percent of the lane wide. */
export interface LaneSegment {
  label: string;
  /** Working Hours, with a `+` while the stretch is still running. */
  hours: string;
  share: number;
}

export interface StatusSegment extends LaneSegment {
  status: StatusType;
}

export interface AssigneeSegment extends LaneSegment {
  /** `none`: no Assignee yet; `gap`: an Unassigned Gap after the last Assignee left. */
  kind: "assignee" | "gap" | "none";
}

export interface InsightShowcase {
  /** `idlePeriods`: e.g. "one idle period". */
  waiting: { figure: string; idlePeriods: string };
  handoff: { figure: string; workingDays: number };
  /** The unusual Focus metric as the big `figure` and its `unit`; the other one as a plain `aside`. */
  focus: { figure: string; unit: string; aside: string };
  statusLane: StatusSegment[];
  assigneeLane: AssigneeSegment[];
}

/**
 * Each segment's share of the lane, in percent to one decimal: in proportion
 * to its hours, except that none is narrower than MIN_SHARE.
 */
function laneShares(hours: number[]): number[] {
  const total = hours.reduce((sum, h) => sum + h, 0);
  const isShort = hours.map((h) => (h / total) * 100 < MIN_SHARE);
  const shortCount = isShort.filter(Boolean).length;
  const longHours = hours.reduce((sum, h, i) => (isShort[i] ? sum : sum + h), 0);
  const longSpace = 100 - shortCount * MIN_SHARE;
  return hours.map((h, i) =>
    isShort[i] ? MIN_SHARE : Math.round((h / longHours) * longSpace * 10) / 10,
  );
}

const hoursLabel = ({ hours, ongoing }: { hours: number; ongoing?: boolean }) =>
  `${hours}h${ongoing ? "+" : ""}`;

/** What the landing page shows for the snapshot's Insights. */
export function buildInsightShowcase(snapshot: AtlasSnapshot): InsightShowcase {
  const gapHours = snapshot.handoff.unassignedGapHours;
  const { idlePeriods } = snapshot.waiting;
  const { inProgress, tasksStarted, unusual } = snapshot.focus;
  const inProgressText = `${inProgress} In Progress Tasks at once`;
  const tasksStartedText = `${tasksStarted} Tasks Started`;
  const statusShares = laneShares(snapshot.statusHistory.map((s) => s.hours));
  const assigneeShares = laneShares(snapshot.assigneeHistory.map((s) => s.hours));

  return {
    waiting: {
      figure: `${Math.floor(snapshot.waiting.idleHoursAtLeast / 10) * 10}+`,
      idlePeriods: idlePeriods === 1 ? "one idle period" : `${idlePeriods} idle periods`,
    },
    handoff: {
      figure: String(gapHours),
      workingDays: Math.floor(gapHours / HOURS_PER_WORKING_DAY),
    },
    focus:
      unusual === "tasksStarted"
        ? { figure: String(tasksStarted), unit: "Tasks Started", aside: inProgressText }
        : { figure: String(inProgress), unit: "In Progress Tasks at once", aside: tasksStartedText },
    statusLane: snapshot.statusHistory.map((segment, i) => ({
      status: segment.status,
      label: STATUS_LABELS[segment.status],
      hours: hoursLabel(segment),
      share: statusShares[i],
    })),
    assigneeLane: snapshot.assigneeHistory.map((segment, i) => {
      const kind = segment.assignee ? "assignee" : segment.unassignedGap ? "gap" : "none";
      return {
        kind,
        label: segment.assignee ?? (kind === "gap" ? "Unassigned Gap" : "No Assignee yet"),
        hours: hoursLabel(segment),
        share: assigneeShares[i],
      };
    }),
  };
}
