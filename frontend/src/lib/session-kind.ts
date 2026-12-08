/** The part of a Supabase session that says what kind of user holds it. */
export type SessionLike = { user: { is_anonymous?: boolean } } | null;

/** A Demo Visitor's session (a Supabase anonymous user). */
export function isAnonymousSession(session: SessionLike): boolean {
  return session?.user.is_anonymous === true;
}

/** A registered user's session, as opposed to no session or an anonymous one. */
export function isRegisteredSession(session: SessionLike): boolean {
  return session !== null && !isAnonymousSession(session);
}
