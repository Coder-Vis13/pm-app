import { formatIntelligenceCard } from "@/data/project-overview/formatters";
import { atlasTaskInsights, type AtlasSnapshot } from "@/lib/insight-showcase";

import atlas from "./atlas-insights.json" with { type: "json" };

/**
 * The real Insights on Atlas Mobile Launch, as the landing page shows them
 * (ticket 16). backend/test/landing-insights.test.ts checks the JSON against
 * the Insight pipeline.
 */
export const ATLAS = atlas as AtlasSnapshot;

/** The hero Task's Insights, formatted exactly as the overview's cards show them. */
export const ATLAS_TASK_CARDS = atlasTaskInsights(ATLAS).map((insight) =>
  formatIntelligenceCard(insight, ATLAS.task.title),
);
