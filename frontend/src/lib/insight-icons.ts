import { Hourglass, Shuffle, UserRoundX, type LucideIcon } from "lucide-react";

import type { InsightType } from "@/data/project-overview/formatters";

/**
 * One icon per Insight type, shared by the landing page, the Insight cards
 * and the Workflow Signals totals (ticket 21), so each type looks the same
 * everywhere.
 */
export const INSIGHT_ICONS: Record<InsightType, LucideIcon> = {
  waiting: Hourglass,
  handoff: UserRoundX,
  focus: Shuffle,
};
