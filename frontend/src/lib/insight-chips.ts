import type {
  InsightType,
  InsightFilter,
} from "@/data/project-overview/formatters";

export interface InsightChip {
  id: InsightFilter;
  label: string;
  count: number;
  /** Nothing to show: the chip stays visible but can't be picked. */
  disabled: boolean;
}

const CHIPS: { id: InsightFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "waiting", label: "Waiting" },
  { id: "handoff", label: "Handoffs" },
  { id: "focus", label: "Focus" },
];

/** The Insight filter chips with their counts (ticket 21). */
export function insightChips(cards: { type: InsightType }[]): InsightChip[] {
  return CHIPS.map(({ id, label }) => {
    const count =
      id === "all" ? cards.length : cards.filter((card) => card.type === id).length;
    return { id, label, count, disabled: id !== "all" && count === 0 };
  });
}

/** The filter actually shown: a chosen chip that has emptied falls back to All. */
export function activeInsightFilter(
  chips: InsightChip[],
  chosen: InsightFilter
): InsightFilter {
  return chips.find((chip) => chip.id === chosen)?.disabled ? "all" : chosen;
}
