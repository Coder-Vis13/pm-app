import type { PriorityLevel, ProjectInsight, StatusType } from "@/types/database";

/**
 * The real Insight pipeline's output on the seeded Atlas Mobile Launch
 * Project (src/data/landing/atlas-insights.json), as the landing page uses it
 * (ticket 16). Hours are Working Hours. Idle Time that is still running is
 * the smallest it gets in a Demo Workspace (right after the weekly seed shift).
 */
export interface AtlasSnapshot {
  project: string;
  task: {
    title: string;
    section: string;
    priority: PriorityLevel;
    status: StatusType;
    assignees: string[];
    overdue: boolean;
  };
  waiting: { idleHoursAtLeast: number; idlePeriods: number; moreIdleThanRestOfProject: boolean };
  handoff: { handoffs: number; unassignedGapHours: number; from: string; to: string };
}

const insight = (
  type: "waiting" | "handoff",
  metrics: Record<string, number>,
): ProjectInsight => ({
  id: `atlas-${type}`,
  project_id: null,
  insight_type: type,
  entity_type: "task",
  entity_id: null,
  score: null,
  metrics,
  narrative: null,
  computed_at: "",
});

/**
 * The Waiting and Handoff Insights the pipeline raises on the snapshot's Task,
 * in the shape the API returns them, so the landing page can show them with
 * the overview's own card formatter. Its one idle period is still open, so
 * its Idle Time is all current Idle Time.
 */
export function atlasTaskInsights(snapshot: AtlasSnapshot): ProjectInsight[] {
  const { waiting, handoff } = snapshot;
  return [
    insight("waiting", {
      idleHours: waiting.idleHoursAtLeast,
      currentIdleHours: waiting.idleHoursAtLeast,
      idleSegmentCount: waiting.idlePeriods,
    }),
    insight("handoff", {
      handoffCount: handoff.handoffs,
      maxGapHours: handoff.unassignedGapHours,
    }),
  ];
}
