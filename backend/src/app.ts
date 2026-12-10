import express from "express";
import cors from "cors";
import { requireUser } from "./middleware/auth";
import { errorHandler } from "./middleware/errorHandler";
import projectRoutes from "./routes/projects";
import sectionRoutes from "./routes/sections";
import taskRoutes from "./routes/tasks";
import workspaceRoutes from "./routes/workspaces";
import dependencyRoutes from "./routes/dependencies";
import historyRoutes from "./routes/history";
import metricsRoutes from "./routes/metrics";
import insightsRoutes from "./routes/insights";
import demoRoutes from "./routes/demo";
import { invitationRoutes, publicInvitationRoutes, workspaceInvitationRoutes } from "./routes/invitations";
import { mailerFromEnv, type Mailer } from "./lib/mailer";
import { supabase } from "./lib/supabaseClient";


export interface AppOptions {
  /** Sends Invitation emails; defaults to the Mailer the environment selects. */
  mailer?: Mailer;
}

export function createApp({ mailer = mailerFromEnv() }: AppOptions = {}) {
  const app = express();

  // Behind a proxy (Render) req.ip is the proxy's, which would put every client
  // in one rate-limit bucket, so trust that many X-Forwarded-For hops.
  const proxyHops = Number(process.env.TRUST_PROXY_HOPS || (process.env.RENDER ? 1 : 0));
  if (proxyHops > 0) app.set("trust proxy", proxyHops);

  app.use(cors());
  app.use(express.json());

  // Also reads one row, so an uptime pinger keeps both this server and the
  // Supabase project awake (a free Supabase project pauses after a week idle).
  app.get("/health", async (_req, res) => {
    const { error } = await supabase.from("app_user").select("id").limit(1);
    if (error) {
      res.status(503).json({ ok: false });
      return;
    }
    res.json({ ok: true });
  });

  // Token routes: the token is the credential, so these skip sign-in.
  app.use("/api/invitations", publicInvitationRoutes());

  app.use(requireUser);

  app.use("/api/workspaces/:workspaceId/invitations", workspaceInvitationRoutes(mailer));
  app.use("/api/invitations", invitationRoutes(mailer));
  app.use("/api/workspaces", workspaceRoutes);
  app.use("/api/projects", projectRoutes);
  app.use("/api/projects/:projectId/sections", sectionRoutes);
  app.use("/api/tasks", taskRoutes);
  app.use("/api/dependencies", dependencyRoutes);
  app.use("/api/history", historyRoutes);
  app.use("/api/metrics", metricsRoutes);
  app.use("/api/insights", insightsRoutes);
  app.use("/api/demo", demoRoutes);

  app.use(errorHandler);

  return app;
}
