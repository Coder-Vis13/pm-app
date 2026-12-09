import type { WorkspaceWithRole } from "../../types/database";

interface WorkspaceSwitcherProps {
  workspaces: readonly WorkspaceWithRole[];
  currentWorkspaceId: string | undefined;
  onSwitchWorkspace: (workspaceId: string) => void;
}

/** Shows the current Workspace's name; with several Workspaces, lets you pick one. */
export function WorkspaceSwitcher({ workspaces, currentWorkspaceId, onSwitchWorkspace }: WorkspaceSwitcherProps) {
  if (workspaces.length === 0) return null;

  if (workspaces.length === 1) {
    return (
      <p className="truncate px-4 pb-2 text-xs font-medium text-neutral-500" title={workspaces[0].name}>
        {workspaces[0].name}
      </p>
    );
  }

  return (
    <div className="px-3 pb-2">
      <select
        aria-label="Switch workspace"
        value={currentWorkspaceId ?? ""}
        onChange={(event) => onSwitchWorkspace(event.target.value)}
        className="w-full truncate rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700"
      >
        {workspaces.map((workspace) => (
          <option key={workspace.id} value={workspace.id}>
            {workspace.name}
          </option>
        ))}
      </select>
    </div>
  );
}
