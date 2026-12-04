import { Router, type Request } from "express";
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

router.post("/workspace", async (req, res, next) => {
  try {
    const userId = requireDemoVisitor(req);
    const workspaceId = await getOwnedWorkspaceId(userId);
    res.json(await seedDemoWorkspace(userId, workspaceId, new Date()));
  } catch (err) {
    next(err);
  }
});

router.post("/workspace/reset", async (req, res, next) => {
  try {
    const userId = requireDemoVisitor(req);
    const workspaceId = await getOwnedWorkspaceId(userId);
    res.json(await resetDemoWorkspace(userId, workspaceId, new Date()));
  } catch (err) {
    next(err);
  }
});

export default router;
