import type { WorkspaceWithRole } from "../types/database";

/**
 * The Workspace the app shows: the one the signed-in user owns, else the first
 * listed. Leaving a Workspace therefore lands you in your own.
 */
export function pickCurrentWorkspace(
  workspaces: WorkspaceWithRole[] | undefined,
  userId: string | null
): WorkspaceWithRole | undefined {
  return workspaces?.find((workspace) => workspace.owner_user_id === userId) ?? workspaces?.[0];
}
