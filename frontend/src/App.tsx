import { Navigate, Route, Routes } from "react-router";
import { RedirectIfSignedIn } from "./auth/RedirectIfSignedIn";
import { RequireSession } from "./auth/RequireSession";
import { useSession } from "./auth/useSession";
import { SidebarLayout } from "./components/sidebar";
import { APP_PATH, LANDING_PATH, SIGN_IN_PATH, SIGN_UP_PATH } from "./lib/app-route";
import { INVITE_PATH_PREFIX } from "./lib/invite-page";
import { InvitePage } from "./pages/InvitePage";
import { LandingPage } from "./pages/LandingPage";
import { SignInPage } from "./pages/SignInPage";
import { SignUpPage } from "./pages/SignUpPage";

/** The signed-in app. Each screen has its own address (see `screenAt`). */
function AppShell() {
  const userId = useSession().session?.user.id;
  // Keyed by user, so a user replaced from another tab starts over and refetches.
  return <SidebarLayout key={userId} appName="Flowsight" />;
}

function App() {
  return (
    <Routes>
      <Route element={<RedirectIfSignedIn />}>
        <Route path={LANDING_PATH} element={<LandingPage />} />
        <Route path={SIGN_IN_PATH} element={<SignInPage />} />
        <Route path={SIGN_UP_PATH} element={<SignUpPage />} />
      </Route>
      <Route path={`${INVITE_PATH_PREFIX}/:token`} element={<InvitePage />} />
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
