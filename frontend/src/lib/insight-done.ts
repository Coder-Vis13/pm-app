import type { ProjectInsight } from "@/types/database";

/**
 * Whether an Insight is about a Done Task, so its card is marked as history
 * (IC-11). A Focus Insight is about a Member and carries no Status.
 */
export function isAboutDoneTask(
  insight: Pick<ProjectInsight, "entity_type" | "entity_status">
): boolean {
  return insight.entity_type === "task" && insight.entity_status === "done";
}
