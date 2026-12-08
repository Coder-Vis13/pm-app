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

/**
 * What each Insight type is called as a group: on the filter chips and on
 * the Workflow Signals totals.
 */
export const INSIGHT_GROUP_LABELS: Record<InsightType, string> = {
  waiting: "Waiting",
  handoff: "Handoffs",
  focus: "Focus",
};

const CHIPS: { id: InsightFilter; label: string }[] = [
  { id: "all", label: "All" },
  ...(Object.keys(INSIGHT_GROUP_LABELS) as InsightType[]).map((type) => ({
    id: type,
    label: INSIGHT_GROUP_LABELS[type],
  })),
];

/** The Insights a filter shows. */
export function filterInsightCards<Card extends { type: InsightType }>(
  cards: Card[],
  filter: InsightFilter
): Card[] {
  if (filter === "all") return cards;
  return cards.filter((card) => card.type === filter);
}

/** The Insight filter chips with their counts (ticket 21). */
export function insightChips(cards: { type: InsightType }[]): InsightChip[] {
  return CHIPS.map(({ id, label }) => {
    const count = filterInsightCards(cards, id).length;
    return { id, label, count, disabled: id !== "all" && count === 0 };
  });
}

/** How many Insights the panel shows before "Show all" is pressed. */
export const COLLAPSED_INSIGHT_COUNT = 4;

/**
 * The Insights the panel shows for a filter (ticket 24): the first few until
 * expanded, then every one. `showAllCount` is the N of the "Show all (N)"
 * toggle, or null when the filter has too few Insights to need it.
 */
export function insightPanel<Card extends { type: InsightType }>(
  cards: Card[],
  filter: InsightFilter,
  expanded: boolean
): { visible: Card[]; showAllCount: number | null } {
  const filtered = filterInsightCards(cards, filter);
  return {
    visible: expanded ? filtered : filtered.slice(0, COLLAPSED_INSIGHT_COUNT),
    showAllCount: filtered.length > COLLAPSED_INSIGHT_COUNT ? filtered.length : null,
  };
}

/** The filter actually shown: a chosen chip that has emptied falls back to All. */
export function activeInsightFilter(
  chips: InsightChip[],
  chosen: InsightFilter
): InsightFilter {
  return chips.find((chip) => chip.id === chosen)?.disabled ? "all" : chosen;
}
