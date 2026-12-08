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
  /** One for each measure above its Baseline that also reads differently from it. */
  barPairs: EvidencePair[];
}

/** The narrowest bar for a figure above zero, so it never looks like none. */
const MIN_BAR_PERCENT = 2;

function barPercent(amount: number, largest: number): number {
  if (amount <= 0) return 0;
  return Math.max(MIN_BAR_PERCENT, Math.round((amount / largest) * 100));
}

function toBarPairs(type: InsightType, metrics: Record<string, unknown>): EvidencePair[] {
  return MEASURES[type].flatMap(({ key, panelLabel, format }) => {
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
  const barPairs = toBarPairs(type, metrics);
  if (barPairs.length === 0) return null;

  return {
    subjectLabel: SUBJECTS[type].subjectLabel,
    typicalLabel: SUBJECTS[type].typicalLabel,
    barPairs,
  };
}
