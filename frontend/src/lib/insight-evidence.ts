import type { InsightType } from "@/data/project-overview/formatters";
import { formatTime, typicalLabel } from "./insight-comparison.ts";

interface EvidenceMeasure {
  /** The field's name in the Insight's `metrics`. */
  key: string;
  label: string;
  format: (amount: number) => string;
}

function time(key: string, label: string): EvidenceMeasure {
  return { key, label, format: formatTime };
}

function count(key: string, label: string): EvidenceMeasure {
  return { key, label, format: String };
}

/** Every measure detection looks at for each type, in the order the panel lists them. */
const MEASURES: Record<InsightType, EvidenceMeasure[]> = {
  waiting: [
    time("idleHours", "Idle Time"),
    count("idleSegmentCount", "Idle periods"),
    time("currentIdleHours", "Current idle period"),
  ],
  handoff: [
    time("maxGapHours", "Longest Unassigned Gap"),
    time("averageGapHours", "Average Unassigned Gap"),
    count("handoffCount", "Handoffs"),
    time("statusTransitionDelayHours", "Average Status Interval"),
  ],
  focus: [
    count("concurrentInProgress", "Tasks In Progress"),
    count("tasksStarted", "Tasks Started"),
  ],
};

export interface EvidenceBar {
  value: string;
  /** The bar's width, as a share of the larger figure in its pair. */
  percent: number;
}

export interface EvidencePair {
  key: string;
  label: string;
  /** This Task's or Member's figure. */
  subject: EvidenceBar;
  /** The Project's Baseline. */
  typical: EvidenceBar;
}

export interface InsightEvidence {
  subjectLabel: string;
  typicalLabel: string;
  measures: EvidencePair[];
  /** How the Insight was found. */
  sentence: string;
}

/** The narrowest bar for a figure above zero, so it never looks like none. */
const MIN_BAR_PERCENT = 2;

function barPercent(amount: number, largest: number): number {
  if (amount <= 0) return 0;
  return Math.max(MIN_BAR_PERCENT, Math.round((amount / largest) * 100));
}

function barPairs(type: InsightType, metrics: Record<string, unknown>): EvidencePair[] {
  const baselines = (metrics.baselines ?? {}) as Record<string, unknown>;

  return MEASURES[type].flatMap(({ key, label, format }) => {
    const value = metrics[key];
    const baseline = baselines[key];
    if (typeof value !== "number" || typeof baseline !== "number") return [];

    const largest = Math.max(value, baseline);
    const bar = (amount: number): EvidenceBar => ({
      value: format(amount),
      percent: barPercent(amount, largest),
    });
    return [{ key, label, subject: bar(value), typical: bar(baseline) }];
  });
}

/** The method behind an Insight, with its score against the cutoff if it has one. */
function howFound(
  type: InsightType,
  metrics: Record<string, unknown>,
  score: number | null
): string | null {
  const { method, sampleSize, threshold } = metrics;
  if (typeof sampleSize !== "number") return null;
  // The sample is the rows detection compared, which needn't be every Task or Member.
  const compared =
    type === "focus"
      ? `${sampleSize} Members of this Project`
      : `${sampleSize} Tasks in this Project`;

  if (method === "iqr") {
    return `Found by an outlier test (IQR) comparing ${compared}.`;
  }
  if (method !== "isolation_forest") return null;

  const found = `Found by an Isolation Forest model trained on ${compared}.`;
  if (score === null || typeof threshold !== "number") return found;
  const shown = score.toFixed(2);
  const cutoff = threshold.toFixed(2);
  const against = shown === cutoff ? "at" : "above";
  return `${found} Its score of ${shown} is ${against} the ${cutoff} cutoff for flagging.`;
}

/**
 * What "See the evidence" shows for an Insight (IC-5). Null on an Insight stored
 * without its method, sample size or Baselines, so its card has no button.
 */
export function insightEvidence(
  type: InsightType,
  metrics: Record<string, unknown>,
  score: number | null
): InsightEvidence | null {
  const sentence = howFound(type, metrics, score);
  const measures = barPairs(type, metrics);
  if (!sentence || measures.length === 0) return null;

  return {
    subjectLabel: type === "focus" ? "This Member" : "This Task",
    typicalLabel: typicalLabel(type),
    measures,
    sentence,
  };
}
