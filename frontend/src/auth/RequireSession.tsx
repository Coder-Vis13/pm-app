import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { LANDING_PATH } from "../lib/app-route";
import { useSession } from "./useSession";

/** Renders `children` only with a session; otherwise redirects to the landing page (DM-4). */
export function RequireSession({ children }: { children: ReactNode }) {
  const { session, isLoading } = useSession();

  if (isLoading) return null;
  if (!session) return <Navigate to={LANDING_PATH} replace />;
  return children;
}
