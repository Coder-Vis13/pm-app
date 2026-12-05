import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { Activity, GitBranch, Lightbulb, Loader2 } from "lucide-react";

import { pingHealth } from "@/api/health";
import { useSession } from "@/auth/useSession";
import { Button } from "@/components/ui/button";
import { APP_PATH, type AppRouteState } from "@/lib/app-route";
import { startDemo } from "@/lib/demo";

const SOURCE_REPO_URL = "https://github.com/Coder-Vis13/pm-app";

const FEATURES = [
  {
    icon: GitBranch,
    title: "Projects & Dependencies",
    description: "Organise Tasks into Sections and link the work that has to finish first.",
  },
  {
    icon: Activity,
    title: "Project Health",
    description: "See at a glance which Projects are Healthy, At Risk or Critical.",
  },
  {
    icon: Lightbulb,
    title: "Insights",
    description: "Spot unusual waiting, handoffs and split focus from workflow history.",
  },
];

/**
 * `settingUp`: signing in and setting up the Demo Workspace.
 * `awaitingSession`: set up; waiting for the session to reach the AuthProvider.
 */
type DemoStatus = "idle" | "settingUp" | "awaitingSession" | "error";

/** Public landing page at `/` (DM-1, DM-2, DM-3). */
export function LandingPage() {
  const navigate = useNavigate();
  const { isAnonymous } = useSession();
  const [status, setStatus] = useState<DemoStatus>("idle");
  const [appState, setAppState] = useState<AppRouteState>({});

  // Wake a sleeping backend so the app loads faster.
  useEffect(() => {
    void pingHealth();
  }, []);

  // Navigate once the new session has reached the AuthProvider, so the
  // `/app` session guard doesn't bounce the visitor back here.
  useEffect(() => {
    if (status === "awaitingSession" && isAnonymous) navigate(APP_PATH, { state: appState });
  }, [status, isAnonymous, navigate, appState]);

  const isWorking = status === "settingUp" || status === "awaitingSession";

  const handleTryDemo = async () => {
    if (isWorking) return;
    setStatus("settingUp");
    try {
      const { projectId } = await startDemo();
      setAppState({ projectId });
      setStatus("awaitingSession");
    } catch {
      setStatus("error");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <div className="flex w-full max-w-xl flex-col gap-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Flowsight</h1>
          <p className="text-muted-foreground">
            A project-management workspace for organising Tasks, Dependencies and team workflow
            in one place.
          </p>
        </header>

        <ul className="flex flex-col gap-4">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <li key={title} className="flex gap-3">
              <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{description}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="flex flex-col items-start gap-2">
          {isAnonymous && status === "idle" ? (
            <Button size="lg" onClick={() => navigate(APP_PATH)}>
              Continue your demo
            </Button>
          ) : (
            <>
              <Button size="lg" onClick={handleTryDemo} disabled={isWorking}>
                {isWorking && <Loader2 className="animate-spin" aria-hidden />}
                {isWorking
                  ? "Setting up your demo workspace…"
                  : status === "error"
                    ? "Retry"
                    : "Try the demo — no sign-up"}
              </Button>
              {status === "error" ? (
                <p role="alert" className="text-sm text-destructive">
                  Couldn't start the demo. Please try again.
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Your own private Demo Workspace with sample data. Deleted after 7 days.
                </p>
              )}
            </>
          )}
        </div>

        <a
          href={SOURCE_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          View the source on GitHub
        </a>
      </div>
    </main>
  );
}
