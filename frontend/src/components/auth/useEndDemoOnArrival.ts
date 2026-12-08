import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router";

import { useSession } from "@/auth/useSession";
import { shouldEndDemo } from "@/lib/leave-demo";
import { signOut } from "@/lib/supabase";

/** Ends the demo for a Demo Visitor who chose to leave it for this page. */
export function useEndDemoOnArrival() {
  const navigate = useNavigate();
  const { pathname, search, hash, state } = useLocation();
  const { session } = useSession();
  const endDemo = shouldEndDemo(state, session);

  useEffect(() => {
    if (!endDemo) return;
    // Forget the request, so a reload or Back can't end a later demo.
    navigate({ pathname, search, hash }, { replace: true, state: null });
    void signOut();
  }, [endDemo, navigate, pathname, search, hash]);
}
