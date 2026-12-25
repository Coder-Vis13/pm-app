import type { WorkspaceWithRole } from "../types/database";

/**
 * The Workspace the app shows: the one the user picked (and the browser
 * remembered) if they still belong to it, else the one they own, else the first
 * listed. Leaving a Workspace therefore lands you in your own.
 */
export function pickCurrentWorkspace(
  workspaces: WorkspaceWithRole[] | undefined,
  userId: string | null,
  rememberedId?: string | null
): WorkspaceWithRole | undefined {
  return (
    (rememberedId ? workspaces?.find((workspace) => workspace.id === rememberedId) : undefined) ??
    workspaces?.find((workspace) => workspace.owner_user_id === userId) ??
    workspaces?.[0]
  );
}

/**
 * The Workspace to show: the addressed Project's, if the address names one the
 * user belongs to, so a Project never appears under another Workspace's name.
 */
export function workspaceForAddress(
  workspaces: WorkspaceWithRole[] | undefined,
  userId: string | null,
  rememberedId: string | null,
  addressedId: string | null | undefined
): WorkspaceWithRole | undefined {
  return (
    workspaces?.find((workspace) => workspace.id === addressedId) ??
    pickCurrentWorkspace(workspaces, userId, rememberedId)
  );
}

/** The slice of `Storage` we need, so tests can pass a fake. */
export interface WorkspaceStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

// Scoped to the user so a different user in the same browser doesn't inherit it.
const storageKey = (userId: string) => `current-workspace:${userId}`;

export function browserStorage(): WorkspaceStorage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function recallWorkspace(storage: WorkspaceStorage | null, userId: string): string | null {
  try {
    return storage?.getItem(storageKey(userId)) ?? null;
  } catch {
    return null;
  }
}

export function rememberWorkspace(
  storage: WorkspaceStorage | null,
  userId: string,
  workspaceId: string
): void {
  try {
    storage?.setItem(storageKey(userId), workspaceId);
  } catch {
    // Storage blocked: the choice just won't survive a reload.
  }
}
