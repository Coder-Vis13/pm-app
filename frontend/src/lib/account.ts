import { isRegisteredSession, type SessionLike } from "./session-kind.ts";

/** The parts of a Supabase session that say who holds it. */
type AccountSession = {
  user: NonNullable<SessionLike>["user"] & {
    id: string;
    email?: string;
    user_metadata?: { name?: unknown };
  };
} | null;

export interface AccountDetails {
  userId: string;
  name: string;
  email: string;
}

/**
 * Who the account menu shows, or `null` for no menu: nobody is signed in, or
 * it's a Demo Visitor. The name falls back the way the signup trigger's does.
 */
export function accountDetails(session: AccountSession): AccountDetails | null {
  if (!session || !isRegisteredSession(session)) return null;
  const { id, email = "", user_metadata } = session.user;
  const given = typeof user_metadata?.name === "string" ? user_metadata.name.trim() : "";
  return { userId: id, name: given || email.split("@")[0] || "Guest", email };
}
