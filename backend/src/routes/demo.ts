import { Router, type Request, type RequestHandler } from "express";
import { AppError } from "../lib/errors";
import { getUserId, isAnonymous } from "../utils/auth";
import { resetDemoWorkspace, seedDemoWorkspace } from "../services/demoSeedService";
import { getOwnedWorkspaceId } from "../services/workspaceService";

// Demo API (§5.3): only Demo Visitors may set up or reset their own Demo Workspace.

const router = Router();

function requireDemoVisitor(req: Request): string {
  if (!isAnonymous(req)) {
    throw new AppError("Only Demo Visitors can set up or reset a Demo Workspace", 403);
  }
  return getUserId(req);
}

type DemoWorkspaceAction = typeof seedDemoWorkspace | typeof resetDemoWorkspace;

/** Runs `action` on the requesting Demo Visitor's own Workspace and sends its result. */
function demoWorkspaceHandler(action: DemoWorkspaceAction): RequestHandler {
  return async (req, res, next) => {
    try {
      const userId = requireDemoVisitor(req);
      const workspaceId = await getOwnedWorkspaceId(userId);
      res.json(await action(userId, workspaceId, new Date()));
    } catch (err) {
      next(err);
    }
  };
}

router.post("/workspace", demoWorkspaceHandler(seedDemoWorkspace));
router.post("/workspace/reset", demoWorkspaceHandler(resetDemoWorkspace));

export default router;
