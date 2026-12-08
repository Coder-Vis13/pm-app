import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";

import { addProjectMember, removeProjectMember } from "@/api/project";
import { getProjectMembers } from "@/api/user";
import { getWorkspaceMembers } from "@/api/workspace";
import { useSession } from "@/auth/useSession";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api-client";
import { invalidateAfterTaskChange } from "@/lib/invalidate-after-task-change";
import { queryKeys } from "@/lib/query-keys";
import type { RoleType } from "@/types/database";

interface ProjectMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  workspaceId?: string | null;
}

const ROLES: RoleType[] = ["admin", "editor", "viewer"];

const ROLE_LABELS: Record<RoleType, string> = {
  admin: "Admin",
  editor: "Editor",
  viewer: "Viewer",
};

const ROLE_ITEMS = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));

function isRole(value: unknown): value is RoleType {
  return typeof value === "string" && (ROLES as string[]).includes(value);
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

/** Lists a Project's Members; a Project Admin or Workspace Admin can change Roles, remove and add. */
export function ProjectMembersDialog({
  open,
  onOpenChange,
  projectId,
  workspaceId,
}: ProjectMembersDialogProps) {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const currentUserId = session?.user.id ?? null;

  const [newMemberId, setNewMemberId] = useState<string | null>(null);
  const [newMemberRole, setNewMemberRole] = useState<RoleType>("editor");

  // Same key as the overview header, so this is served from cache.
  const membersQuery = useQuery({
    queryKey: queryKeys.projectMembers(projectId),
    queryFn: () => getProjectMembers(projectId),
    enabled: open,
  });

  const workspaceMembersQuery = useQuery({
    queryKey: queryKeys.workspaceMembers(workspaceId ?? ""),
    queryFn: () => getWorkspaceMembers(workspaceId!),
    enabled: open && !!workspaceId,
  });

  const refreshMembers = () =>
    queryClient.invalidateQueries({ queryKey: queryKeys.projectMembers(projectId) });

  const saveMember = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: RoleType }) =>
      addProjectMember(projectId, userId, role),
    onSuccess: async () => {
      setNewMemberId(null);
      await refreshMembers();
    },
  });

  const removeMember = useMutation({
    mutationFn: (userId: string) => removeProjectMember(projectId, userId),
    onSuccess: async () => {
      // The backend also unassigns them from this Project's Tasks.
      void queryClient.invalidateQueries({
        queryKey: queryKeys.allTaskAssignees(),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.allTaskAssigneeEvents(),
      });
      void queryClient.invalidateQueries({ queryKey: ["task-detail"] });
      invalidateAfterTaskChange(queryClient, { projectId });
      await refreshMembers();
    },
  });

  const members = [...(membersQuery.data ?? [])].sort((a, b) =>
    (a.app_user?.name ?? "").localeCompare(b.app_user?.name ?? "")
  );
  const memberIds = new Set(members.map((member) => member.user_id));

  const myProjectRole = members.find((m) => m.user_id === currentUserId)?.role;
  const myWorkspaceRole = workspaceMembersQuery.data?.find(
    (m) => m.user_id === currentUserId
  )?.role;
  const canManage = myProjectRole === "admin" || myWorkspaceRole === "admin";

  const candidates = (workspaceMembersQuery.data ?? [])
    .filter((m) => m.user_id && !memberIds.has(m.user_id))
    .sort((a, b) => (a.app_user?.name ?? "").localeCompare(b.app_user?.name ?? ""));
  const candidateItems = candidates.map((m) => ({
    value: m.user_id!,
    label: m.app_user?.name ?? "Unknown user",
  }));

  const busy = saveMember.isPending || removeMember.isPending;
  const mutationError = saveMember.error ?? removeMember.error;

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) {
          saveMember.reset();
          removeMember.reset();
          setNewMemberId(null);
        }
        onOpenChange(value);
      }}
    >
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-neutral-100 px-6 py-5">
          <DialogTitle className="text-base font-semibold">Project team</DialogTitle>
          <DialogDescription className="text-xs">
            {canManage
              ? "Add Workspace Members to this Project, change their Role or remove them. Removing someone also unassigns them from this Project's Tasks."
              : "Only a Project Admin or Workspace Admin can change this Project's team."}
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-5 overflow-y-auto px-6 py-5">
          {membersQuery.isPending ? (
            <p className="text-sm text-neutral-500">Loading members...</p>
          ) : membersQuery.error ? (
            <p className="text-sm text-red-600">{errorMessage(membersQuery.error)}</p>
          ) : (
            <ul className="divide-y divide-neutral-100">
              {members.map((member) => {
                const userId = member.user_id!;
                const isMe = userId === currentUserId;
                const editable = canManage && !isMe;
                return (
                  <li key={member.id} className="flex items-center gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-neutral-800">
                        {member.app_user?.name ?? "Unknown user"}
                        {isMe && <span className="font-normal text-neutral-500"> (you)</span>}
                      </p>
                    </div>

                    {editable ? (
                      <Select
                        value={member.role}
                        items={ROLE_ITEMS}
                        onValueChange={(value) => {
                          if (isRole(value) && value !== member.role) {
                            saveMember.mutate({ userId, role: value });
                          }
                        }}
                        disabled={busy}
                      >
                        <SelectTrigger
                          size="sm"
                          className="w-28 border-neutral-200 text-xs"
                          aria-label={`Role of ${member.app_user?.name ?? "member"}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ROLES.map((role) => (
                            <SelectItem key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="w-28 text-xs text-neutral-500">
                        {ROLE_LABELS[member.role]}
                      </span>
                    )}

                    {canManage && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-neutral-400 hover:text-red-600"
                        disabled={!editable || busy}
                        aria-label={`Remove ${member.app_user?.name ?? "member"} from the Project`}
                        title={isMe ? "You can't remove yourself" : "Remove from Project"}
                        onClick={() => removeMember.mutate(userId)}
                      >
                        <X className="size-4" />
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {canManage && workspaceId && (
            <div className="space-y-2 border-t border-neutral-100 pt-4">
              <p className="text-xs font-medium text-neutral-500">Add a Workspace Member</p>
              {workspaceMembersQuery.isPending ? (
                <p className="text-sm text-neutral-500">Loading Workspace Members...</p>
              ) : workspaceMembersQuery.error ? (
                <p className="text-sm text-red-600">
                  {errorMessage(workspaceMembersQuery.error)}
                </p>
              ) : candidates.length === 0 ? (
                <p className="text-sm text-neutral-500">
                  Every Workspace Member is already on this Project.
                </p>
              ) : (
                <div className="flex items-center gap-2">
                  <Select
                    value={newMemberId}
                    items={candidateItems}
                    onValueChange={(value) => setNewMemberId(value ?? null)}
                    disabled={busy}
                  >
                    <SelectTrigger
                      size="sm"
                      className="min-w-0 flex-1 border-neutral-200 text-xs"
                      aria-label="Workspace Member to add"
                    >
                      <SelectValue placeholder="Choose a person" />
                    </SelectTrigger>
                    <SelectContent>
                      {candidateItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select
                    value={newMemberRole}
                    items={ROLE_ITEMS}
                    onValueChange={(value) => {
                      if (isRole(value)) setNewMemberRole(value);
                    }}
                    disabled={busy}
                  >
                    <SelectTrigger
                      size="sm"
                      className="w-28 border-neutral-200 text-xs"
                      aria-label="Role for the new member"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLES.map((role) => (
                        <SelectItem key={role} value={role}>
                          {ROLE_LABELS[role]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Button
                    size="sm"
                    disabled={!newMemberId || busy}
                    onClick={() => {
                      if (newMemberId) {
                        saveMember.mutate({ userId: newMemberId, role: newMemberRole });
                      }
                    }}
                  >
                    {saveMember.isPending ? <Loader2 className="size-4 animate-spin" /> : "Add"}
                  </Button>
                </div>
              )}
            </div>
          )}

          {mutationError && (
            <p className="text-sm text-red-600">{errorMessage(mutationError)}</p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
