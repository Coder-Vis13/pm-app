import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOutIcon, Trash2Icon } from "lucide-react";

import {
  changeWorkspaceMemberRole,
  getWorkspaceMembers,
  removeWorkspaceMember,
} from "@/api/workspace";
import { useSession } from "@/auth/useSession";
import { InviteMembersDialog } from "@/components/InviteMembersDialog";
import { PendingInvitations } from "@/components/PendingInvitations";
import { RoleSelect } from "@/components/RoleSelect";
import { SidebarConfirmDialog } from "@/components/sidebar/SidebarDialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { getInitials } from "@/lib/task-format";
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
    <div className="p-4 sm:p-8">
      <div className="space-y-6">
        <header className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            Members
          </h1>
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
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40 hover:bg-muted/40">
                  <TableHead className="h-10 px-5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Member
                  </TableHead>
                  <TableHead className="h-10 px-5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Workspace Role
                  </TableHead>
                  <TableHead className="h-10 px-5 text-right">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarFallback userId={row.userId} className="font-medium">
                            {getInitials(row.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="truncate text-sm font-medium text-foreground">
                              {row.name}
                            </span>
                            {row.isCurrentUser && (
                              <span className="text-xs text-muted-foreground">(you)</span>
                            )}
                            {row.isOwner && <Badge variant="secondary">Workspace Owner</Badge>}
                          </div>
                          <p className="truncate text-xs text-muted-foreground">
                            {row.email ?? "No email"}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-5 py-3">
                      {row.canChangeRole ? (
                        <RoleSelect
                          value={row.role}
                          onChange={(role) => changeRole.mutate({ userId: row.userId, role })}
                          disabled={changeRole.isPending}
                          ariaLabel={`Workspace Role of ${row.name}`}
                        />
                      ) : (
                        <span className="px-2.5 text-sm text-muted-foreground">
                          {ROLE_LABELS[row.role]}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="px-5 py-3 text-right">
                      {row.canRemove && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => askToRemove(row, false)}
                        >
                          <Trash2Icon aria-hidden="true" />
                          Remove
                        </Button>
                      )}
                      {row.canLeave && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => askToRemove(row, true)}
                        >
                          <LogOutIcon aria-hidden="true" />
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

        {invite.visible && !isAnonymous && workspaceId && (
          <PendingInvitations workspaceId={workspaceId} />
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
          onSent={() =>
            void queryClient.invalidateQueries({
              queryKey: queryKeys.workspaceInvitations(workspaceId),
            })
          }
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
