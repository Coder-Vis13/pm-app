import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, X } from "lucide-react";

import { inviteMembers } from "@/api/workspace";
import { RoleSelect } from "@/components/RoleSelect";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api-client";
import { addEmailChips, describeInviteResult } from "@/lib/invite-members";
import type { InviteMembersResponse, RoleType } from "@/types/database";

interface InviteMembersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  workspaceName: string;
  /** Called after a send, so the page can refresh what depends on Invitations. */
  onSent?: () => void;
}

/** Invite members: email chips and a Workspace Role (default Editor); shows what happened to each address. */
export function InviteMembersDialog({
  open,
  onOpenChange,
  workspaceId,
  workspaceName,
  onSent,
}: InviteMembersDialogProps) {
  const [chips, setChips] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [role, setRole] = useState<RoleType>("editor");
  const [response, setResponse] = useState<InviteMembersResponse | null>(null);

  const send = useMutation({
    mutationFn: (emails: string[]) => inviteMembers(workspaceId, emails, role),
    onSuccess: (data) => {
      setResponse(data);
      setChips([]);
      setDraft("");
      onSent?.();
    },
  });

  const commitDraft = () => {
    if (draft.trim()) setChips((current) => addEmailChips(current, draft));
    setDraft("");
  };

  const submit = () => {
    const emails = draft.trim() ? addEmailChips(chips, draft) : chips;
    if (emails.length === 0) return;
    setChips(emails);
    setDraft("");
    send.mutate(emails);
  };

  const close = (value: boolean) => {
    if (!value) {
      send.reset();
      setResponse(null);
      setChips([]);
      setDraft("");
      setRole("editor");
    }
    onOpenChange(value);
  };

  const error =
    send.error instanceof ApiError || send.error instanceof Error
      ? send.error.message
      : send.error
        ? "Sending the invitations failed. Please try again."
        : null;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-lg gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-lg">
        <DialogHeader className="border-b border-neutral-100 px-6 py-5">
          <DialogTitle className="text-base font-semibold">Invite members</DialogTitle>
          <DialogDescription className="text-xs">
            We'll email each person a personal link to join {workspaceName}. It only works for
            their address and expires after 7 days. They can view every project, but can't change
            its tasks until you add them to it.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto px-6 py-5">
          {response ? (
            <ul className="divide-y divide-neutral-100" aria-label="Invitation results">
              {response.results.map(({ email, result }) => (
                <li key={email} className="py-2.5">
                  <p className="text-sm font-medium text-neutral-800">{email}</p>
                  <p
                    className={
                      result === "invited" ? "text-xs text-neutral-500" : "text-xs text-amber-700"
                    }
                  >
                    {describeInviteResult(result)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <div className="space-y-1.5">
                <label htmlFor="invite-emails" className="text-xs font-medium text-neutral-500">
                  Email addresses
                </label>
                <div className="flex flex-wrap gap-1.5 rounded-lg border border-neutral-200 p-2">
                  {chips.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 rounded-full bg-neutral-100 py-0.5 pl-2.5 pr-1 text-xs text-neutral-800"
                    >
                      {email}
                      <button
                        type="button"
                        aria-label={`Remove ${email}`}
                        className="rounded-full p-0.5 text-neutral-400 hover:text-red-600"
                        onClick={() => setChips((current) => current.filter((c) => c !== email))}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="invite-emails"
                    className="min-w-40 flex-1 bg-transparent text-sm outline-none"
                    placeholder={chips.length ? "Add another" : "name@example.com"}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onBlur={commitDraft}
                    onPaste={(event) => {
                      event.preventDefault();
                      setChips((current) =>
                        addEmailChips(current, event.clipboardData.getData("text"))
                      );
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !draft.trim()) return;
                      if (["Enter", ",", ";", " "].includes(event.key)) {
                        event.preventDefault();
                        commitDraft();
                      } else if (event.key === "Backspace" && !draft) {
                        setChips((current) => current.slice(0, -1));
                      }
                    }}
                  />
                </div>
                <p className="text-xs text-neutral-400">Up to 20 addresses at a time.</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-neutral-500">Workspace Role</span>
                <RoleSelect value={role} onChange={setRole} ariaLabel="Workspace Role for invitees" />
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-neutral-100 px-6 py-4">
          {response ? (
            <>
              <Button variant="ghost" onClick={() => setResponse(null)}>
                Invite more
              </Button>
              <Button onClick={() => close(false)}>Done</Button>
            </>
          ) : (
            <>
              <Button variant="ghost" onClick={() => close(false)}>
                Cancel
              </Button>
              <Button
                onClick={submit}
                disabled={send.isPending || (chips.length === 0 && !draft.trim())}
              >
                {send.isPending && <Loader2 className="size-4 animate-spin" />}
                Send invitations
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
