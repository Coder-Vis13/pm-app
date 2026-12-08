import type { InsightType } from "@/data/project-overview/formatters";
import { formatDurationWords } from "./duration.ts";
import { plural } from "./plural.ts";

interface Measure {
  /** The field's name in the Insight's `metrics`. */
  key: string;
  /** What the measure is called, given the Insight's other metrics. */
  label: (value: number, metrics: Record<string, unknown>) => string;
  /** A value or Baseline of this measure on its own. */
  format: (amount: number) => string;
}

/** A duration in working days or less; a Baseline of nothing reads "None". */
export function formatTime(hours: number): string {
  return hours > 0 ? formatDurationWords(hours) : "None";
}

function time(key: string, label: Measure["label"]): Measure {
  return { key, label, format: formatTime };
}

function count(key: string, label: (value: number) => string): Measure {
  return { key, label, format: String };
}

/**
 * Each type's measures. Waiting and Handoff Insights are about time, so they
 * show the first one listed that has a value, never a count. Focus Insights
 * are about counts and show the one furthest above its Baseline.
 */
const MEASURES: Record<InsightType, Measure[]> = {
  waiting: [time("idleHours", () => "Idle")],
  handoff: [
    time("maxGapHours", (_, metrics) =>
      Number(metrics.handoffCount ?? 0) > 1 ? "Longest Unassigned Gap" : "Unassigned Gap"
    ),
    time("statusTransitionDelayHours", () => "Average Status Interval"),
  ],
  focus: [
    count("concurrentInProgress", (n) => `${n === 1 ? "Task" : "Tasks"} In Progress`),
    count("tasksStarted", (n) => `${n === 1 ? "Task" : "Tasks"} Started`),
  ],
};

/** What a Baseline is called beside the figure it is compared with. */
export function typicalLabel(type: InsightType): string {
  return type === "focus" ? "Typical" : "Typical here";
}

export interface BaselineComparison {
  /** The compared measure's field in the Insight's `metrics`. */
  key: string;
  value: string;
  label: string;
  typical: string;
  typicalLabel: string;
}

/**
 * One of the Insight's measures set against the Project's Baseline for it
 * (IC-4). Null if there is nothing to compare, as on an Insight stored without
 * Baselines.
 */
export function compareWithBaseline(
  type: InsightType,
  metrics: Record<string, unknown>
): BaselineComparison | null {
  const baselines = (metrics.baselines ?? {}) as Record<string, unknown>;
  let chosen: { comparison: BaselineComparison; ratio: number } | null = null;

  for (const { key, label, format } of MEASURES[type]) {
    const value = metrics[key];
    const baseline = baselines[key];
    if (typeof value !== "number" || typeof baseline !== "number") continue;
    // Nothing to point at, even over a Baseline of 0.
    if (value <= 0) continue;

    const ratio = baseline > 0 ? value / baseline : Infinity;
    if (chosen && ratio <= chosen.ratio) continue;

    chosen = {
      comparison: {
        key,
        value: format(value),
        label: label(value, metrics),
        typical: format(baseline),
        typicalLabel: typicalLabel(type),
      },
      ratio,
    };
    if (type !== "focus") break;
  }

  return chosen?.comparison ?? null;
}

function waitingContext(metrics: Record<string, unknown>): string {
  const current = Number(metrics.currentIdleHours ?? 0);
  const periods = Number(metrics.idleSegmentCount ?? 0);

  if (periods <= 1) {
    return current > 0
      ? "Still Idle, in one unbroken stretch."
      : "Spent in a single idle period.";
  }
  const spread = `Spread across ${plural(periods, "idle period")}`;
  return current > 0
    ? `${spread}; the current one has lasted ${formatDurationWords(current)}.`
    : `${spread}.`;
}

function handoffContext(metrics: Record<string, unknown>, shown: string): string {
  const handoffs = Number(metrics.handoffCount ?? 0);

  if (shown !== "maxGapHours") {
    return handoffs > 0
      ? `Handed off ${plural(handoffs, "time")}.`
      : "No Handoffs recorded.";
  }
  return handoffs > 1
    ? `Handed off ${handoffs} times; this was the longest wait for a new Assignee.`
    : "It had no Assignee for this long before being handed off.";
}

function focusContext(metrics: Record<string, unknown>, shown: string): string {
  const active = Number(metrics.concurrentInProgress ?? 0);
  const started = Number(metrics.tasksStarted ?? 0);

  if (shown === "tasksStarted") {
    return active > 0
      ? `Has ${plural(active, "task")} in progress right now.`
      : "Has no tasks in progress right now.";
  }
  // Tasks Started has no time limit, so the wording must not suggest one (IC-12).
  return `Has worked on ${plural(started, "task")} while ${
    started === 1 ? "it was" : "they were"
  } in progress.`;
}

const CONTEXT: Record<
  InsightType,
  (metrics: Record<string, unknown>, shown: string) => string
> = {
  waiting: waitingContext,
  handoff: handoffContext,
  focus: focusContext,
};

/** The card's sentence beside a comparison: the facts the comparison doesn't show. */
export function formatComparisonContext(
  type: InsightType,
  metrics: Record<string, unknown>,
  comparison: BaselineComparison
): string {
  return CONTEXT[type](metrics, comparison.key);
}
