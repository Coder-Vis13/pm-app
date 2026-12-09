import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  changeWorkspaceMemberRole,
  getWorkspaceMembers,
  removeWorkspaceMember,
} from "@/api/workspace";
import { useSession } from "@/auth/useSession";
import { InviteMembersDialog } from "@/components/InviteMembersDialog";
import { RoleSelect } from "@/components/RoleSelect";
import { SidebarConfirmDialog } from "@/components/sidebar/SidebarDialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { inviteButtonState } from "@/lib/invite-members";
import { queryKeys } from "@/lib/query-keys";
import { ROLE_LABELS } from "@/lib/role-labels";
import { workspaceMemberRows } from "@/lib/workspace-members";
import type { RoleType, Workspace } from "@/types/database";

import { ErrorState, LoadingState } from "./section-task-ui";

interface WorkspaceMembersPageProps {
  /** The current Workspace; undefined while it loads. */
  workspace: Workspace | undefined;
  /** Called after the signed-in user leaves the Workspace. */
  onLeftWorkspace: () => void;
}

interface PendingRemoval {
  userId: string;
  name: string;
  isSelf: boolean;
}

/** The confirmation dialog's copy, by whether the signed-in user is the one going. */
const REMOVAL_COPY = {
  leave: {
    title: "Leave Workspace",
    confirmLabel: "Leave",
    message: (workspaceName: string) =>
      `Leave ${workspaceName}? You will lose access to its Projects and be removed from its Tasks.`,
  },
  remove: {
    title: "Remove Member",
    confirmLabel: "Remove",
    message: (workspaceName: string, memberName: string) =>
      `Remove ${memberName} from ${workspaceName}? They will lose access to its Projects and be removed from its Tasks.`,
  },
} as const;

/**
 * Workspace settings → Members: who has access to the Workspace, with their
 * Workspace Role. A Workspace Admin can change every Role but the Workspace
 * Owner's and remove Members; any Member but the Owner can leave. Everyone
 * else sees Roles read-only. A Workspace Admin can also invite people by email.
 */
export function WorkspaceMembersPage({ workspace, onLeftWorkspace }: WorkspaceMembersPageProps) {
  const workspaceId = workspace?.id;
  const { session, isAnonymous } = useSession();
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

  const [pendingRemoval, setPendingRemoval] = useState<PendingRemoval | null>(null);
  const removeMember = useMutation({
    mutationFn: ({ userId }: PendingRemoval) => removeWorkspaceMember(workspaceId!, userId),
    onSuccess: async (_result, removal) => {
      setPendingRemoval(null);
      if (removal.isSelf) {
        // The Workspace list no longer has this Workspace, so the next one becomes current.
        await queryClient.invalidateQueries({ queryKey: queryKeys.workspaces() });
        queryClient.removeQueries({ queryKey: queryKeys.workspaceMembers(workspaceId ?? "") });
        onLeftWorkspace();
        return;
      }
      await queryClient.invalidateQueries({
        queryKey: queryKeys.workspaceMembers(workspaceId ?? ""),
      });
    },
  });

  const askToRemove = (row: { userId: string; name: string }, isSelf: boolean) => {
    removeMember.reset();
    setPendingRemoval({ userId: row.userId, name: row.name, isSelf });
  };

  const workspaceName = workspace?.name ?? "this Workspace";
  const removalCopy = pendingRemoval?.isSelf ? REMOVAL_COPY.leave : REMOVAL_COPY.remove;
  let removeError: string | null = null;
  if (removeMember.error) {
    removeError =
      removeMember.error instanceof Error
        ? removeMember.error.message
        : "Removing the Member failed. Please try again.";
  }

  const rows = workspaceMemberRows(membersQuery.data ?? [], currentUserId);
  const invite = inviteButtonState({
    isAdmin: rows.some((row) => row.isCurrentUser && row.role === "admin"),
    // A Workspace owned by a Demo Visitor is a Demo Workspace.
    isDemo: isAnonymous,
  });
  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <div className="p-8">
      <div className="space-y-6">
        <header className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Workspace settings{workspace ? ` · ${workspace.name}` : ""}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Members
            </h1>
            <p className="text-sm text-muted-foreground">
              Everyone with access to this Workspace, and their Workspace Role.
            </p>
          </div>
          {invite.visible && workspaceId && (
            <Tooltip>
              <TooltipTrigger
                delay={0}
                closeOnClick={false}
                render={<span className="inline-flex" tabIndex={invite.disabled ? 0 : undefined} />}
              >
                <Button disabled={invite.disabled} onClick={() => setInviteOpen(true)}>
                  Invite members
                </Button>
              </TooltipTrigger>
              {invite.tooltip && <TooltipContent>{invite.tooltip}</TooltipContent>}
            </Tooltip>
          )}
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
          <LoadingState message="Loading Members..." />
        ) : (
          <div className="overflow-hidden rounded-lg border border-neutral-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Name</TableHead>
                  <TableHead className="px-4">Email</TableHead>
                  <TableHead className="px-4">Workspace Role</TableHead>
                  <TableHead className="px-4 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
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
                      {row.canChangeRole ? (
                        <RoleSelect
                          value={row.role}
                          onChange={(role) => changeRole.mutate({ userId: row.userId, role })}
                          disabled={changeRole.isPending}
                          ariaLabel={`Workspace Role of ${row.name}`}
                        />
                      ) : (
                        ROLE_LABELS[row.role]
                      )}
                    </TableCell>
                    <TableCell className="px-4 text-right">
                      {row.canRemove && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => askToRemove(row, false)}
                        >
                          Remove
                        </Button>
                      )}
                      {row.canLeave && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => askToRemove(row, true)}
                        >
                          Leave Workspace
                        </Button>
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

      {workspaceId && (
        <InviteMembersDialog
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          workspaceId={workspaceId}
          workspaceName={workspaceName}
        />
      )}

      {pendingRemoval && (
        <SidebarConfirmDialog
          title={removalCopy.title}
          message={removalCopy.message(workspaceName, pendingRemoval.name)}
          confirmLabel={removalCopy.confirmLabel}
          isSubmitting={removeMember.isPending}
          error={removeError}
          onConfirm={() => removeMember.mutate(pendingRemoval)}
          onCancel={() => setPendingRemoval(null)}
        />
      )}
    </div>
  );
}
