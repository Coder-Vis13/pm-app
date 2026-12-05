import { buildInsightShowcase, type AtlasSnapshot } from "@/lib/insight-showcase";

import atlas from "./atlas-insights.json" with { type: "json" };

/**
 * The real Insights on Atlas Mobile Launch, as the landing page shows them
 * (ticket 16). backend/test/landing-insights.test.ts checks the JSON against
 * the Insight pipeline.
 */
export const ATLAS = atlas as AtlasSnapshot;
export const ATLAS_SHOWCASE = buildInsightShowcase(ATLAS);
