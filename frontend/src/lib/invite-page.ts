import type { RoleType } from "../types/database.ts";
import type { SessionLike } from "./session-kind.ts";

/** What `GET /api/invitations/by-token/:token` tells whoever holds the link. */
export interface InvitePreview {
  workspaceId: string;
  workspaceName: string;
  inviterName: string;
  role: RoleType;
  maskedEmail: string;
  status: "pending" | "expired" | "cancelled" | "used";
  accountExists: boolean;
}

export const INVITE_PATH_PREFIX = "/invite";
export const invitePath = (token: string) => `${INVITE_PATH_PREFIX}/${token}`;

/** The same masking the backend applies: first letter, stars, domain. */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local[0]}${"*".repeat(Math.max(local.length - 1, 2))}@${domain}`;
}

type InviteSession = (NonNullable<SessionLike> & { user: { id: string; email?: string } }) | null;

export type InviteView =
  | { kind: "invalid" }
  | { kind: "unavailable" }
  | { kind: "expired" | "cancelled" | "used" }
  | { kind: "sign-in" }
  | { kind: "sign-up" }
  | { kind: "accept" }
  | { kind: "wrong-account"; maskedEmail: string }
  | { kind: "demo" }
  | { kind: "member"; workspaceId: string };

/**
 * Which state the invite page is in. A link's own state (invalid, expired,
 * cancelled, used) wins, except that a Member of the Workspace who reopens
 * their link is just taken there. The page only knows the masked email, so a
 * signed-in account "matches" when it masks the same way; the server decides.
 * With no preview, only a link the server doesn't know (`notFound`) is invalid;
 * any other failure is `unavailable` and worth retrying.
 */
export function inviteView(input: {
  preview: InvitePreview | null;
  notFound?: boolean;
  session: InviteSession;
  memberWorkspaceIds: string[];
}): InviteView {
  const { preview, session } = input;
  if (!preview) return { kind: input.notFound ? "invalid" : "unavailable" };

  const isDemo = session?.user.is_anonymous === true;
  const matches = Boolean(session?.user.email) && maskEmail(session!.user.email!) === preview.maskedEmail;

  if (
    session &&
    !isDemo &&
    matches &&
    input.memberWorkspaceIds.includes(preview.workspaceId) &&
    (preview.status === "pending" || preview.status === "used")
  ) {
    return { kind: "member", workspaceId: preview.workspaceId };
  }
  if (preview.status !== "pending") return { kind: preview.status };
  // No account at all (an unconfirmed one counts as an account): sign up inline.
  if (!session) return { kind: preview.accountExists ? "sign-in" : "sign-up" };
  if (isDemo) return { kind: "demo" };
  if (!matches) return { kind: "wrong-account", maskedEmail: preview.maskedEmail };
  return { kind: "accept" };
}

/** The first empty field's message, or `null`. The email is the Invitation's, and password strength is Supabase's call. */
export function inviteSignUpInputError(input: { name: string; password: string }): string | null {
  if (!input.name.trim()) return "Enter your name.";
  if (!input.password) return "Choose a password.";
  return null;
}

/** What to tell the invitee when `POST .../signup` fails. A 400 carries its own reason (e.g. a weak password). */
export function inviteSignUpErrorMessage(status: number | undefined, serverMessage?: string): string {
  if (status === 409) {
    return "An account already exists for this email address. Sign in to accept, or confirm your email first if you haven't.";
  }
  if (status === 410 || status === 404) return "This invitation is no longer valid.";
  if (status === 429) return "Too many attempts. Please wait a few minutes and try again.";
  if (status === 400 && serverMessage) return serverMessage;
  return "Couldn't create your account. Please try again.";
}

/** The slice of `sessionStorage` we need, so tests can pass a fake. */
export interface InviteStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const TOKEN_KEY = "invite-token";

export function browserSessionStorage(): InviteStorage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Keeps the token across the sign-in redirect. */
export function rememberInviteToken(storage: InviteStorage | null, token: string): void {
  try {
    storage?.setItem(TOKEN_KEY, token);
  } catch {
    // Storage blocked: the user reopens the link after signing in.
  }
}

export function rememberedInviteToken(storage: InviteStorage | null): string | null {
  try {
    return storage?.getItem(TOKEN_KEY) ?? null;
  } catch {
    return null;
  }
}

export function forgetInviteToken(storage: InviteStorage | null): void {
  try {
    storage?.removeItem(TOKEN_KEY);
  } catch {
    // Nothing to clear.
  }
}
