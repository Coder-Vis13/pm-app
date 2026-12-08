import type { InsightType } from "@/data/project-overview/formatters";
import { formatDurationWords } from "./duration.ts";

// What the Insight card and its evidence panel share: the measures behind each
// type, how to read one against its Baseline and what the two sides are called.

export interface Measure {
  /** The field's name in the Insight's `metrics`. */
  key: string;
  /** What the evidence panel calls the measure. */
  panelLabel: string;
  /**
   * What the card calls it, given the Insight's other metrics. Only a measure
   * with one can be the card's comparison.
   */
  cardLabel?: (value: number, metrics: Record<string, unknown>) => string;
  /** A value or Baseline of this measure on its own. */
  format: (amount: number) => string;
}

/** A duration in working days or less; a Baseline of nothing reads "None". */
function formatTime(hours: number): string {
  return hours > 0 ? formatDurationWords(hours) : "None";
}

function time(key: string, panelLabel: string, cardLabel?: Measure["cardLabel"]): Measure {
  return { key, panelLabel, cardLabel, format: formatTime };
}

function count(key: string, panelLabel: string, cardLabel?: Measure["cardLabel"]): Measure {
  return { key, panelLabel, cardLabel, format: String };
}

/** Every measure detection looks at for each type, in the order they are listed. */
export const MEASURES: Record<InsightType, Measure[]> = {
  waiting: [
    time("idleHours", "Idle Time", () => "Idle"),
    count("idleSegmentCount", "Idle periods"),
    time("currentIdleHours", "Current idle period"),
  ],
  handoff: [
    time("maxGapHours", "Longest Unassigned Gap", (_, metrics) =>
      Number(metrics.handoffCount ?? 0) > 1 ? "Longest Unassigned Gap" : "Unassigned Gap"
    ),
    time("averageGapHours", "Average Unassigned Gap"),
    count("handoffCount", "Handoffs"),
    time("statusTransitionDelayHours", "Average Status Interval", () => "Average Status Interval"),
  ],
  focus: [
    count("concurrentInProgress", "Tasks In Progress", (n) =>
      `${n === 1 ? "Task" : "Tasks"} In Progress`
    ),
    count("tasksStarted", "Tasks Started", (n) => `${n === 1 ? "Task" : "Tasks"} Started`),
  ],
};

/**
 * A measure's value and the Project's Baseline for it. Null unless the Insight
 * stores both.
 */
export function readMeasure(
  metrics: Record<string, unknown>,
  key: string
): { value: number; baseline: number } | null {
  const baselines = (metrics.baselines ?? {}) as Record<string, unknown>;
  const value = metrics[key];
  const baseline = baselines[key];
  return typeof value === "number" && typeof baseline === "number"
    ? { value, baseline }
    : null;
}

interface Subject {
  /** What the Insight's own figure is called. */
  subjectLabel: string;
  /** What a Baseline is called beside it. */
  typicalLabel: string;
  /** What detection compared it with. */
  sampleNoun: string;
}

const TASK: Subject = {
  subjectLabel: "This Task",
  typicalLabel: "Typical here",
  sampleNoun: "Tasks",
};

/** What each type of Insight is about: a Task or a Member. */
export const SUBJECTS: Record<InsightType, Subject> = {
  waiting: TASK,
  handoff: TASK,
  focus: { subjectLabel: "This Member", typicalLabel: "Typical", sampleNoun: "Members" },
};
