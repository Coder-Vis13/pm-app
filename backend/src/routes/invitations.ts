import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { getUserId, isAnonymous } from "../utils/auth";
import type { Mailer } from "../lib/mailer";
import {
  acceptInvitation,
  cancelInvitation,
  getInvitationLink,
  inviteMembers,
  listInvitations,
  previewInvitation,
  resendInvitation,
  signUpFromInvitation,
} from "../services/invitationService";

/** Workspace-scoped Invitation routes, mounted at `/api/workspaces/:workspaceId/invitations`. */
export function workspaceInvitationRoutes(mailer: Mailer) {
  const router = Router({ mergeParams: true });

  router.post<{ workspaceId: string }>("/", async (req, res, next) => {
    try {
      res.json(
        await inviteMembers({
          workspaceId: req.params.workspaceId,
          actorId: getUserId(req),
          actorIsAnonymous: isAnonymous(req),
          rawEmails: req.body.emails,
          rawRole: req.body.role,
          mailer,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  router.get<{ workspaceId: string }>("/", async (req, res, next) => {
    try {
      res.json(
        await listInvitations({
          workspaceId: req.params.workspaceId,
          actorId: getUserId(req),
          actorIsAnonymous: isAnonymous(req),
        })
      );
    } catch (err) {
      next(err);
    }
  });

  return router;
}

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;

/** At most `limit` requests per client IP per window (429 after). Counts are kept in memory. */
const perClientLimit = (limit: number) =>
  rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MS,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many requests. Please wait a few minutes and try again." },
  });

/** Token routes that need no sign-in (the token is the credential); mounted before `requireUser`. */
export function publicInvitationRoutes() {
  const router = Router();

  router.get<{ token: string }>("/by-token/:token", perClientLimit(60), async (req, res, next) => {
    try {
      res.set("Cache-Control", "no-store");
      res.json(await previewInvitation({ token: req.params.token }));
    } catch (err) {
      next(err);
    }
  });

  router.post<{ token: string }>("/by-token/:token/signup", perClientLimit(10), async (req, res, next) => {
    try {
      res.set("Cache-Control", "no-store");
      res.status(201).json(
        await signUpFromInvitation({
          token: req.params.token,
          name: req.body?.name,
          password: req.body?.password,
        })
      );
    } catch (err) {
      next(err);
    }
  });

  return router;
}

/** Invitation-scoped routes for Workspace Admins, mounted at `/api/invitations`. */
export function invitationRoutes(mailer: Mailer) {
  const router = Router();

  router.post<{ token: string }>("/by-token/:token/accept", async (req, res, next) => {
    try {
      res.json(
        await acceptInvitation({
          token: req.params.token,
          userId: getUserId(req),
          isAnonymous: isAnonymous(req),
        })
      );
    } catch (err) {
      next(err);
    }
  });

  router.post<{ id: string }>("/:id/link", async (req, res, next) => {
    try {
      res.json(
        await getInvitationLink({
          invitationId: req.params.id,
          actorId: getUserId(req),
          actorIsAnonymous: isAnonymous(req),
        })
      );
    } catch (err) {
      next(err);
    }
  });

  router.post<{ id: string }>("/:id/resend", async (req, res, next) => {
    try {
      await resendInvitation({
        invitationId: req.params.id,
        actorId: getUserId(req),
        actorIsAnonymous: isAnonymous(req),
        mailer,
      });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  router.delete<{ id: string }>("/:id", async (req, res, next) => {
    try {
      await cancelInvitation({
        invitationId: req.params.id,
        actorId: getUserId(req),
        actorIsAnonymous: isAnonymous(req),
      });
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
