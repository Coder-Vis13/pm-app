import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { APP_PATH } from "../lib/app-route";
import { isRealSession } from "../lib/real-session";
import { useSession } from "./useSession";

/**
 * Renders `children` only without a real session; a signed-in user goes
 * straight to the app. A Demo Visitor stays, so the landing page can offer
 * "Continue your demo". Signing in relies on this too: the redirect happens
 * once the new session reaches the AuthProvider, so `RequireSession` won't
 * bounce the user back.
 */
export function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  // The hash is dropped on purpose: `RequireSession` sends a refused
  // confirmation link to `/signup`, so keeping it would loop.
  if (isRealSession(session)) return <Navigate to={APP_PATH} replace />;
  return children;
}
