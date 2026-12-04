import { Navigate, Route, Routes, useLocation } from "react-router";
import { RequireSession } from "./auth/RequireSession";
import { SidebarLayout } from "./components/sidebar";
import type { AppRouteState } from "./lib/app-route";
import { LandingPage } from "./pages/LandingPage";

/** The signed-in app. Navigation inside it is state-based, not routed. */
function AppShell() {
  const state = useLocation().state as AppRouteState | null;
  return <SidebarLayout appName="PM App" initialProjectId={state?.projectId ?? undefined} />;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route
        path="/app/*"
        element={
          <RequireSession>
            <AppShell />
          </RequireSession>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
