import type { ProjectInsight } from "@/types/database";

/**
 * A card title, with "(you)" after the signed-in user's own name on their Focus
 * Insight, so a name such as "Guest" doesn't read as a placeholder.
 */
export function markIfYou(
  title: string,
  insight: Pick<ProjectInsight, "entity_type" | "entity_id">,
  currentUserId: string | null
): string {
  const isYou =
    insight.entity_type === "user" &&
    currentUserId !== null &&
    insight.entity_id === currentUserId;
  return isYou ? `${title} (you)` : title;
}
