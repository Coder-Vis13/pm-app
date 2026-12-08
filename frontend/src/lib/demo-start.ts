/**
 * `settingUp`: signing in and setting up the Demo Workspace.
 * `awaitingSession`: set up; waiting for the session to reach the AuthProvider.
 */
export type DemoStatus = "idle" | "settingUp" | "awaitingSession" | "error";

export const DEMO_START_ERROR_MESSAGE = "Couldn't start the demo. Please try again.";

/** Whether the demo is on its way, so another start must be ignored. */
export function isDemoStarting(status: DemoStatus): boolean {
  return status === "settingUp" || status === "awaitingSession";
}

/** What a "try the demo" control reads; `idleLabel` is the page's own wording. */
export function demoStartLabel(status: DemoStatus, idleLabel: string): string {
  if (isDemoStarting(status)) return "Setting up your Demo Workspace…";
  return status === "error" ? "Retry" : idleLabel;
}
