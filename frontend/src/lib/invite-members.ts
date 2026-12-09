import type { InvitationStatus, InviteResult, WorkspaceInvitation } from "../types/database";

/** Adds the addresses typed or pasted in `text` (split on commas, semicolons and whitespace) to `chips`, lowercased and without duplicates. */
export function addEmailChips(chips: readonly string[], text: string): string[] {
  const result = [...chips];
  for (const piece of text.split(/[\s,;]+/)) {
    const email = piece.trim().toLowerCase();
    if (email && !result.includes(email)) result.push(email);
  }
  return result;
}

const RESULT_DESCRIPTIONS: Record<InviteResult, string> = {
  invited: "Invitation sent",
  already_member: "Already a Member of this Workspace",
  already_invited: "Already invited",
  invalid_email: "Not a valid email address",
  not_delivered:
    "Invitation saved, but the email could not be sent. Copy its link from the pending list.",
};

/** What happened to one address, in plain language. */
export function describeInviteResult(result: InviteResult): string {
  return RESULT_DESCRIPTIONS[result];
}

export const INVITATION_BADGES: Record<InvitationStatus, string> = {
  pending: "Pending",
  expired: "Expired",
  not_delivered: "Not delivered",
};

/** When the Invitation was last emailed, or why it wasn't. */
export function describeLastSent(invitation: Pick<WorkspaceInvitation, "last_sent_at">): string {
  return invitation.last_sent_at
    ? `Sent ${new Date(invitation.last_sent_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`
    : "Not sent";
}

/** Whether the Invite members button shows, and when it is disabled, why. */
export function inviteButtonState({ isAdmin, isDemo }: { isAdmin: boolean; isDemo: boolean }) {
  return {
    visible: isAdmin,
    disabled: isDemo,
    tooltip: isDemo ? "Create an account to invite teammates" : null,
  };
}
