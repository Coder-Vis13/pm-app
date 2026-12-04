import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { queryClient } from "@/lib/query-client";
import { SessionContext, type SessionState } from "./session-context";

/** Holds the current Supabase session; read it with `useSession()`. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Fires INITIAL_SESSION right away with the stored session, then on every change.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      // Don't let the next user see the previous user's cached data.
      if (event === "SIGNED_OUT") queryClient.clear();
      setSession(next);
      setIsLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);

  const value = useMemo<SessionState>(
    () => ({
      session,
      isAnonymous: session?.user.is_anonymous === true,
      isLoading,
    }),
    [session, isLoading]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
