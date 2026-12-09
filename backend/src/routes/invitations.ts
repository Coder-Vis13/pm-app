import { Router } from "express";
import { getUserId, isAnonymous } from "../utils/auth";
import type { Mailer } from "../lib/mailer";
import { inviteMembers } from "../services/invitationService";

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

  return router;
}
