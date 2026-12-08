/**
 * A Task Insight's "Holds up N Tasks" line (IC-6), or null when there is none
 * to show: nothing is held up, or the Insight is about a Member.
 */
export function heldUpLine(count: number | null | undefined): string | null {
  if (!count) return null;
  return `Holds up ${count} Task${count === 1 ? "" : "s"}`;
}
