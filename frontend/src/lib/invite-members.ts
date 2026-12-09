import type { InviteResult } from "../types/database";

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

/** Whether the Invite members button shows, and when it is disabled, why. */
export function inviteButtonState({ isAdmin, isDemo }: { isAdmin: boolean; isDemo: boolean }) {
  return {
    visible: isAdmin,
    disabled: isDemo,
    tooltip: isDemo ? "Create an account to invite teammates" : null,
  };
}
