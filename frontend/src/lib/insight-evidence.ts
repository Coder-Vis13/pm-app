import type { InsightType } from "@/data/project-overview/formatters";
import { MEASURES, readMeasure, SUBJECTS } from "./insight-measures.ts";

export interface EvidenceBar {
  value: string;
  /** The bar's width, as a share of this Task's or Member's figure. */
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
  /** At most two, the most important first. */
  barPairs: EvidencePair[];
}

/** The narrowest bar for a figure above zero, so it never looks like none. */
const MIN_BAR_PERCENT = 2;

function barPercent(amount: number, largest: number): number {
  if (amount <= 0) return 0;
  return Math.max(MIN_BAR_PERCENT, Math.round((amount / largest) * 100));
}

/**
 * Every measure of each type, the most important to a reader first. All stay in
 * the running, the one on the card face too, so the limit never leaves an
 * Insight without evidence.
 */
const BY_IMPORTANCE: Record<InsightType, string[]> = {
  waiting: ["idleHours", "currentIdleHours", "idleSegmentCount"],
  handoff: ["maxGapHours", "handoffCount", "statusTransitionDelayHours", "averageGapHours"],
  focus: ["concurrentInProgress", "tasksStarted"],
};

const MAX_BAR_PAIRS = 2;

function toBarPairs(type: InsightType, metrics: Record<string, unknown>): EvidencePair[] {
  return BY_IMPORTANCE[type].flatMap((measureKey) => {
    const { key, panelLabel, format } = MEASURES[type].find((m) => m.key === measureKey)!;
    const read = readMeasure(metrics, key);
    // A figure at or below the typical one is no evidence (ticket 36).
    if (!read || read.value <= read.baseline) return [];
    const { value, baseline } = read;
    // Nor is one that rounds to the same words as the typical one.
    if (format(value) === format(baseline)) return [];

    const bar = (amount: number): EvidenceBar => ({
      value: format(amount),
      percent: barPercent(amount, value),
    });
    return [{ key, label: panelLabel, subject: bar(value), typical: bar(baseline) }];
  });
}

/**
 * What "See the evidence" shows for an Insight (IC-5). Null when there is no
 * pair to show, including when no Baseline is stored, so the card has no button.
 */
export function insightEvidence(
  type: InsightType,
  metrics: Record<string, unknown>
): InsightEvidence | null {
  const barPairs = toBarPairs(type, metrics).slice(0, MAX_BAR_PAIRS);
  if (barPairs.length === 0) return null;

  return {
    subjectLabel: SUBJECTS[type].subjectLabel,
    typicalLabel: SUBJECTS[type].typicalLabel,
    barPairs,
  };
}
