import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { changeWorkspaceMemberRole, getWorkspaceMembers } from "@/api/workspace";
import { useSession } from "@/auth/useSession";
import { RoleSelect } from "@/components/RoleSelect";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { queryKeys } from "@/lib/query-keys";
import { ROLE_LABELS } from "@/lib/role-labels";
import { workspaceMemberRows } from "@/lib/workspace-members";
import type { RoleType, Workspace } from "@/types/database";

import { ErrorState, LoadingState } from "./section-task-ui";

interface WorkspaceMembersPageProps {
  /** The current Workspace; undefined while it loads. */
  workspace: Workspace | undefined;
}

/**
 * Workspace settings → Members: who has access to the Workspace, with their
 * Workspace Role. A Workspace Admin can change every Role but the Workspace
 * Owner's; everyone else sees Roles read-only. Remove, Leave and Invitations
 * will live here too.
 */
export function WorkspaceMembersPage({ workspace }: WorkspaceMembersPageProps) {
  const workspaceId = workspace?.id;
  const { session } = useSession();
  const currentUserId = session?.user.id ?? null;
  const queryClient = useQueryClient();

  // Same key as the Project Members dialog, so they share the cache.
  const membersQuery = useQuery({
    queryKey: queryKeys.workspaceMembers(workspaceId ?? ""),
    queryFn: () => getWorkspaceMembers(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const changeRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: RoleType }) =>
      changeWorkspaceMemberRole(workspaceId!, userId, role),
    onSuccess: async () => {
      // An Admin may change their own Role, which the Workspace list reports.
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspaces() });
      await queryClient.invalidateQueries({
        queryKey: queryKeys.workspaceMembers(workspaceId ?? ""),
      });
    },
  });

  const rows = workspaceMemberRows(membersQuery.data ?? [], currentUserId);

  return (
    <div className="p-8">
      <div className="space-y-6">
        <header className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Workspace settings{workspace ? ` · ${workspace.name}` : ""}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Members
          </h1>
          <p className="text-sm text-muted-foreground">
            Everyone with access to this Workspace, and their Workspace Role.
          </p>
        </header>

        {membersQuery.error ? (
          <ErrorState
            message={
              membersQuery.error instanceof Error
                ? membersQuery.error.message
                : "Failed to load the Workspace's Members."
            }
          />
        ) : !workspaceId || membersQuery.isPending ? (
          <LoadingState message="Loading members..." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-neutral-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Name</TableHead>
                  <TableHead className="px-4">Email</TableHead>
                  <TableHead className="px-4">Workspace Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell className="px-4 font-medium text-neutral-800">
                      <span className="inline-flex items-center gap-2">
                        {row.name}
                        {row.isCurrentUser && (
                          <span className="font-normal text-neutral-500">(you)</span>
                        )}
                        {row.isOwner && <Badge variant="secondary">Workspace Owner</Badge>}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 text-neutral-600">
                      {row.email ?? <span className="text-neutral-400">No email</span>}
                    </TableCell>
                    <TableCell className="px-4 text-neutral-600">
                      {row.canChangeRole && row.userId ? (
                        <RoleSelect
                          value={row.role}
                          onChange={(role) => changeRole.mutate({ userId: row.userId!, role })}
                          disabled={changeRole.isPending}
                          ariaLabel={`Workspace Role of ${row.name}`}
                        />
                      ) : (
                        ROLE_LABELS[row.role]
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        {changeRole.error && (
          <p role="alert" className="text-sm text-red-600">
            {changeRole.error instanceof Error
              ? changeRole.error.message
              : "Changing the Workspace Role failed. Please try again."}
          </p>
        )}
      </div>
    </div>
  );
}
