import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckIcon, LinkIcon, SendIcon, XIcon } from "lucide-react";

import {
  cancelInvitation,
  copyInvitationLink,
  getInvitations,
  resendInvitation,
} from "@/api/workspace";
import { SidebarConfirmDialog } from "@/components/sidebar/SidebarDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { INVITATION_BADGES, describeLastSent } from "@/lib/invite-members";
import { queryKeys } from "@/lib/query-keys";
import { ROLE_LABELS } from "@/lib/role-labels";
import type { WorkspaceInvitation } from "@/types/database";

const BADGE_CLASS: Record<WorkspaceInvitation["status"], string> = {
  pending: "",
  expired: "border-amber-300 text-amber-700",
  not_delivered: "border-red-300 text-red-700",
};

/** Open Invitations of a Workspace, for its Admins: Copy link (fallback when email fails) and Cancel. */
export function PendingInvitations({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient();
  const queryKey = queryKeys.workspaceInvitations(workspaceId);
  const invitations = useQuery({
    queryKey,
    queryFn: () => getInvitations(workspaceId),
  });

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyLink = useMutation({
    mutationFn: async (invitation: WorkspaceInvitation) => {
      const { url } = await copyInvitationLink(invitation.id);
      await navigator.clipboard.writeText(url);
      return invitation.id;
    },
    onSuccess: (id) => {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 2000);
    },
  });

  const resend = useMutation({
    mutationFn: (invitation: WorkspaceInvitation) => resendInvitation(invitation.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey }),
  });

  const [pendingCancel, setPendingCancel] = useState<WorkspaceInvitation | null>(null);
  const cancel = useMutation({
    mutationFn: (invitation: WorkspaceInvitation) => cancelInvitation(invitation.id),
    onSuccess: async () => {
      setPendingCancel(null);
      await queryClient.invalidateQueries({ queryKey });
    },
  });

  const rows = invitations.data ?? [];
  if (invitations.isPending || rows.length === 0) return null;

  const errorOf = (error: unknown, fallback: string) =>
    error instanceof Error ? error.message : fallback;

  return (
    <section className="space-y-3" aria-label="Pending Invitations">
      <h2 className="text-sm font-semibold text-foreground">Pending Invitations</h2>
      <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {rows.map((invitation) => {
          const isResending = resend.isPending && resend.variables?.id === invitation.id;
          const resendFailed = resend.isError && resend.variables?.id === invitation.id;
          return (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-foreground">
                    {invitation.email}
                  </span>
                  <Badge variant="outline" className={BADGE_CLASS[invitation.status]}>
                    {INVITATION_BADGES[invitation.status]}
                  </Badge>
                </div>
                <p className="truncate text-xs text-muted-foreground">
                  {ROLE_LABELS[invitation.role]} · Invited by{" "}
                  {invitation.inviter_name ?? "a teammate"} · {describeLastSent(invitation)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {invitation.status !== "expired" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={copyLink.isPending}
                    onClick={() => copyLink.mutate(invitation)}
                  >
                    {copiedId === invitation.id ? (
                      <CheckIcon aria-hidden="true" />
                    ) : (
                      <LinkIcon aria-hidden="true" />
                    )}
                    {copiedId === invitation.id ? "Copied" : "Copy link"}
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={isResending}
                  onClick={() => {
                    copyLink.reset();
                    resend.mutate(invitation);
                  }}
                >
                  <SendIcon aria-hidden="true" />
                  {isResending ? "Sending…" : "Resend"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  onClick={() => {
                    cancel.reset();
                    setPendingCancel(invitation);
                  }}
                >
                  <XIcon aria-hidden="true" />
                  Cancel
                </Button>
              </div>
              {resendFailed && (
                <p role="alert" className="w-full text-sm text-red-600">
                  {errorOf(resend.error, "Resending failed. Please try again.")}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {copyLink.error && (
        <p role="alert" className="text-sm text-red-600">
          {errorOf(copyLink.error, "Copying the link failed. Please try again.")}
        </p>
      )}

      {pendingCancel && (
        <SidebarConfirmDialog
          title="Cancel Invitation"
          message={`Cancel the Invitation for ${pendingCancel.email}? Their link will stop working.`}
          confirmLabel="Cancel Invitation"
          isSubmitting={cancel.isPending}
          error={
            cancel.error ? errorOf(cancel.error, "Cancelling failed. Please try again.") : null
          }
          onConfirm={() => cancel.mutate(pendingCancel)}
          onCancel={() => setPendingCancel(null)}
        />
      )}
    </section>
  );
}
