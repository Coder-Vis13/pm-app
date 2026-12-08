import type { InsightType } from "@/data/project-overview/formatters";
import { MEASURES, readMeasure, SUBJECTS } from "./insight-measures.ts";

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
  /** One for each measure the Insight stores with its Baseline. */
  barPairs: EvidencePair[];
  /** How the Insight was found. */
  sentence: string;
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
    if (!read) return [];
    const { value, baseline } = read;

    const largest = Math.max(value, baseline);
    const bar = (amount: number): EvidenceBar => ({
      value: format(amount),
      percent: barPercent(amount, largest),
    });
    return [{ key, label: panelLabel, subject: bar(value), typical: bar(baseline) }];
  });
}

/** Both numbers to two decimals, or as many more as it takes to tell them apart. */
function apart(a: number, b: number): [string, string] {
  let digits = 2;
  // 20 decimals is more than enough to separate any two scores between 0 and 1.
  while (a !== b && digits < 20 && a.toFixed(digits) === b.toFixed(digits)) digits++;
  return [a.toFixed(digits), b.toFixed(digits)];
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
  const compared = `${sampleSize} of this Project's ${SUBJECTS[type].sampleNoun}`;

  if (method === "iqr") {
    return `Found by an outlier test (IQR) comparing ${compared}.`;
  }
  if (method !== "isolation_forest") return null;

  const found = `Found by an Isolation Forest model trained on ${compared}.`;
  if (score === null || typeof threshold !== "number") return found;
  const [shown, cutoff] = apart(score, threshold);
  const against = score === threshold ? "at" : "above";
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
  const barPairs = toBarPairs(type, metrics);
  if (!sentence || barPairs.length === 0) return null;

  return {
    subjectLabel: SUBJECTS[type].subjectLabel,
    typicalLabel: SUBJECTS[type].typicalLabel,
    barPairs,
    sentence,
  };
}
