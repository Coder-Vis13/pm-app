/**
 * Whether the signed-in user has changed away from someone: to another user or
 * to nobody. A token refresh keeps the same id, so it doesn't count.
 */
export function leavesUserBehind(previousUserId: string | null, nextUserId: string | null): boolean {
  return previousUserId !== null && previousUserId !== nextUserId;
}
