function tasks(n: number): string {
  return `${n} task${n === 1 ? "" : "s"}`;
}

/** The sentence on a Focus Insight card (IC-12). */
export function formatFocusExplanation(metrics: Record<string, unknown>): string {
  const active = Number(metrics.concurrentInProgress ?? 0);
  const started = Number(metrics.tasksStarted ?? 0);
  // Tasks Started has no time limit, so the wording must not suggest one.
  const workedOn = `worked on ${tasks(started)} while ${
    started === 1 ? "it was" : "they were"
  } in progress`;

  if (active > 0 && started > 0) {
    return `Has ${tasks(active)} in progress and has ${workedOn}.`;
  }

  if (active > 0) {
    return `Currently has ${tasks(active)} in progress at the same time.`;
  }

  if (started > 0) {
    return `Has ${workedOn}.`;
  }

  return "The workflow history contains active work for this team member.";
}
