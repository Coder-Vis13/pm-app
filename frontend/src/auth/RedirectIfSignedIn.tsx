import { Navigate, Outlet } from "react-router";
import { APP_PATH } from "../lib/app-route";
import { browserSessionStorage, invitePath, rememberedInviteToken } from "../lib/invite-page";
import { isRegisteredSession } from "../lib/session-kind";
import { useSession } from "./useSession";

/**
 * Layout route for the public pages: a registered user goes straight to the
 * app. A Demo Visitor stays, so the landing page can offer
 * "Continue your demo". Signing in relies on this too: the redirect happens
 * once the new session reaches the AuthProvider, so `RequireSession` won't
 * bounce the user back.
 */
export function RedirectIfSignedIn() {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  // The hash is dropped on purpose: `RequireSession` sends a refused
  // confirmation link to `/signup`, so keeping it would loop.
  if (isRegisteredSession(session)) {
    // Someone who left an invite link to sign in goes back to it.
    const inviteToken = rememberedInviteToken(browserSessionStorage());
    return <Navigate to={inviteToken ? invitePath(inviteToken) : APP_PATH} replace />;
  }
  return <Outlet />;
}
