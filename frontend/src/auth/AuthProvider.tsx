import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { queryClient } from "@/lib/query-client";
import { isAnonymousSession } from "@/lib/session-kind";
import { leavesUserBehind } from "@/lib/user-change";
import { SessionContext, type SessionState } from "./session-context";

/** Holds the current Supabase session; read it with `useSession()`. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let userId: string | null = null;
    // Fires INITIAL_SESSION right away with the stored session, then on every change.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      const nextUserId = next?.user.id ?? null;
      // Don't let the next user see the previous user's cached data. The event
      // name isn't enough: another tab can replace one user with another.
      if (leavesUserBehind(userId, nextUserId)) queryClient.clear();
      userId = nextUserId;
      setSession(next);
      setIsLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      session,
      isAnonymous: isAnonymousSession(session),
      isLoading,
    }),
    [session, isLoading]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
