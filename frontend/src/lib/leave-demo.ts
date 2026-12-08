import { isAnonymousSession, type SessionLike } from "./session-kind.ts";

/**
 * Router state for a link that leaves the demo for an auth page. The page ends
 * the demo once it is on screen: signing out while still on `/app` would let
 * `RequireSession` redirect to `/` instead.
 */
export const END_DEMO_STATE = { endDemo: true } as const;

/** Whether arriving on an auth page should sign the Demo Visitor out. */
export function shouldEndDemo(routerState: unknown, session: SessionLike): boolean {
  const asked = (routerState as { endDemo?: boolean } | null)?.endDemo === true;
  return asked && isAnonymousSession(session);
}
