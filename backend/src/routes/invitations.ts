import { Router } from "express";
import { getUserId, isAnonymous } from "../utils/auth";
import type { Mailer } from "../lib/mailer";
import {
  cancelInvitation,
  createInvitationLink,
  inviteMembers,
  listInvitations,
  resendInvitation,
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

/** Invitation-scoped routes for Workspace Admins, mounted at `/api/invitations`. */
export function invitationRoutes(mailer: Mailer) {
  const router = Router();

  router.post<{ id: string }>("/:id/link", async (req, res, next) => {
    try {
      res.json(
        await createInvitationLink({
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
