import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import { useSession } from "@/auth/useSession";
import { screenPath } from "@/lib/app-route";
import { startDemo } from "@/lib/demo";
import { isDemoStarting, type DemoStatus } from "@/lib/demo-start";

/**
 * Try the demo, from wherever it's offered: sets up the Demo Workspace, then
 * opens the app at its Project. Starts are ignored while one is under way.
 */
export function useStartDemo() {
  const navigate = useNavigate();
  const { isAnonymous } = useSession();
  const [status, setStatus] = useState<DemoStatus>("idle");
  const [projectId, setProjectId] = useState<string | null>(null);
  // State updates are async, so a ref guards against a double click.
  const inFlight = useRef(false);

  // Navigate once the new session has reached the AuthProvider, so the
  // `/app` session guard doesn't bounce the Demo Visitor back.
  useEffect(() => {
    if (status === "awaitingSession" && isAnonymous) {
      navigate(screenPath(projectId ? { type: "project", projectId } : { type: "home" }));
    }
  }, [status, isAnonymous, navigate, projectId]);

  const start = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setStatus("settingUp");
    try {
      const { projectId } = await startDemo();
      setProjectId(projectId);
      setStatus("awaitingSession");
    } catch {
      inFlight.current = false;
      setStatus("error");
    }
  };

  return {
    status,
    isStarting: isDemoStarting(status),
    /** Up to date even before the next render. */
    isInFlight: () => inFlight.current,
    start,
  };
}
