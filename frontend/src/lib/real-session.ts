/** A signed-in account, as opposed to no session or a Demo Visitor's anonymous one. */
export function isRealSession(session: { user: { is_anonymous?: boolean } } | null): boolean {
  return session !== null && session.user.is_anonymous !== true;
}
