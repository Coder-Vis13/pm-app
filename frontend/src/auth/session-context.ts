import { createContext } from "react";
import type { Session } from "@supabase/supabase-js";

export interface SessionState {
  session: Session | null;
  /** True for a Demo Visitor (a Supabase anonymous user). */
  isAnonymous: boolean;
  /** True until the stored session has been read on page load. */
  isLoading: boolean;
}

export const SessionContext = createContext<SessionState | null>(null);
