import type { InsightType } from "@/data/project-overview/formatters";
import { plural } from "./plural.ts";

interface Measure {
  /** The field's name in the Insight's `metrics`. */
  key: string;
  /** The measure with its value, in words. */
  describe: (value: number) => string;
  /** The Baseline on its own, as it follows "typical". */
  formatBaseline: (baseline: number) => string;
}

/** Working Hours, to the whole hour; a sliver reads "under 1 h", never "0 h". */
function formatHours(hours: number): string {
  const rounded = Math.round(hours);
  return hours > 0 && rounded === 0 ? "under 1 h" : `${rounded} h`;
}

function hours(key: string, label: string): Measure {
  return {
    key,
    describe: (value) => `${label} ${formatHours(value)}`,
    formatBaseline: formatHours,
  };
}

function count(key: string, describe: (value: number) => string): Measure {
  return { key, describe, formatBaseline: String };
}

/** Each type's measures. On a tie, the one listed first is shown. */
const MEASURES: Record<InsightType, Measure[]> = {
  waiting: [
    hours("idleHours", "Idle"),
    hours("currentIdleHours", "Currently Idle"),
    count("idleSegmentCount", (n) => `Idle ${plural(n, "time")}`),
  ],
  handoff: [
    count("handoffCount", (n) => plural(n, "Handoff")),
    hours("maxGapHours", "Longest Unassigned Gap"),
    hours("averageGapHours", "Average Unassigned Gap"),
    hours("statusTransitionDelayHours", "Average Status Interval"),
  ],
  focus: [
    count("concurrentInProgress", (n) => `${plural(n, "Task")} In Progress`),
    count("tasksStarted", (n) => `${plural(n, "Task")} Started`),
  ],
};

/**
 * The line on an Insight card comparing the measure furthest above the
 * Project's Baseline for it (largest value ÷ Baseline) with that Baseline
 * (IC-4), e.g. "Idle 46 h · typical here: 6 h". Null if there is nothing to
 * compare, as on an Insight stored without Baselines.
 */
export function formatBaselineComparison(
  type: InsightType,
  metrics: Record<string, unknown>
): string | null {
  const baselines = (metrics.baselines ?? {}) as Record<string, unknown>;
  let furthest: { line: string; ratio: number } | null = null;

  for (const { key, describe, formatBaseline } of MEASURES[type]) {
    const value = metrics[key];
    const baseline = baselines[key];
    if (typeof value !== "number" || typeof baseline !== "number") continue;
    // Nothing to point at, even over a Baseline of 0.
    if (value <= 0) continue;

    const ratio = baseline > 0 ? value / baseline : Infinity;
    if (furthest && ratio <= furthest.ratio) continue;

    const typical = type === "focus" ? "typical" : "typical here";
    furthest = {
      line: `${describe(value)} · ${typical}: ${formatBaseline(baseline)}`,
      ratio,
    };
  }

  return furthest?.line ?? null;
}
