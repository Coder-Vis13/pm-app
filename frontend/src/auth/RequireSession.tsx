import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { LANDING_PATH, SIGN_UP_PATH } from "../lib/app-route";
import { confirmationLinkError } from "../lib/confirmation-link";
import { useSession } from "./useSession";

/**
 * Renders `children` only with a session; otherwise redirects to the landing
 * page (DM-4). A refused confirmation link goes to the sign-up page instead,
 * hash and all, so it can say what went wrong.
 */
export function RequireSession({ children }: { children: ReactNode }) {
  const { session, isLoading } = useSession();
  const { hash } = useLocation();

  if (isLoading) return null;
  if (confirmationLinkError(hash)) return <Navigate to={{ pathname: SIGN_UP_PATH, hash }} replace />;
  if (!session) return <Navigate to={LANDING_PATH} replace />;
  return children;
}
