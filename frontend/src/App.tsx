import { Navigate, Route, Routes, useLocation } from "react-router";
import { RedirectIfSignedIn } from "./auth/RedirectIfSignedIn";
import { RequireSession } from "./auth/RequireSession";
import { useSession } from "./auth/useSession";
import { SidebarLayout } from "./components/sidebar";
import {
  APP_PATH,
  LANDING_PATH,
  SIGN_IN_PATH,
  SIGN_UP_PATH,
  type AppRouteState,
} from "./lib/app-route";
import { LandingPage } from "./pages/LandingPage";
import { SignInPage } from "./pages/SignInPage";
import { SignUpPage } from "./pages/SignUpPage";

/** The signed-in app. Navigation inside it is state-based, not routed. */
function AppShell() {
  const state = useLocation().state as AppRouteState | null;
  const userId = useSession().session?.user.id;
  // Keyed by user, so a user replaced from another tab starts over and refetches.
  return (
    <SidebarLayout
      key={userId}
      appName="Flowsight"
      initialProjectId={state?.projectId ?? undefined}
    />
  );
}

function App() {
  return (
    <Routes>
      <Route
        path={LANDING_PATH}
        element={
          <RedirectIfSignedIn>
            <LandingPage />
          </RedirectIfSignedIn>
        }
      />
      <Route
        path={SIGN_IN_PATH}
        element={
          <RedirectIfSignedIn>
            <SignInPage />
          </RedirectIfSignedIn>
        }
      />
      <Route
        path={SIGN_UP_PATH}
        element={
          <RedirectIfSignedIn>
            <SignUpPage />
          </RedirectIfSignedIn>
        }
      />
      <Route
        path={`${APP_PATH}/*`}
        element={
          <RequireSession>
            <AppShell />
          </RequireSession>
        }
      />
      <Route path="*" element={<Navigate to={LANDING_PATH} replace />} />
    </Routes>
  );
}

export default App;
