import { plural } from "./plural.ts";

/**
 * How a Focus sentence words Tasks Started, which has no time limit, so the
 * wording must not suggest one (IC-12).
 */
export function startedInThisProject(started: number): string {
  return `started ${plural(started, "Task")} in this Project`;
}

/** The sentence on a Focus Insight card (IC-12). */
export function formatFocusExplanation(metrics: Record<string, unknown>): string {
  const active = Number(metrics.concurrentInProgress ?? 0);
  const started = Number(metrics.tasksStarted ?? 0);
  const startedHere = startedInThisProject(started);

  if (active > 0 && started > 0) {
    return `Has ${plural(active, "Task")} in progress and has ${startedHere}.`;
  }

  if (active > 0) {
    return `Currently has ${plural(active, "Task")} in progress at the same time.`;
  }

  if (started > 0) {
    return `Has ${startedHere}.`;
  }

  return "The workflow history contains active work for this team member.";
}
