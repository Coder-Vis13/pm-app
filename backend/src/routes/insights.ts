import { Router } from "express";
import { getUserId } from "../utils/auth";
import { requireProjectAccess } from "../services/accessService";
import {
  computeDemoProjectInsights,
  computeProjectInsights,
  getDemoProjectInsights,
  getProjectInsights,
} from "../services/insightsService";
import { requireDemoProjectAccess } from "../services/demoDataService";

const router = Router();

/**
 * Compute a fresh snapshot of AI insights.
 */
router.post(
  "/projects/:projectId/compute",
  async (req, res, next) => {
    try {
      const userId = getUserId(req);

      if (req.isDemoMode) {
        requireDemoProjectAccess(userId, req.params.projectId, "viewer");
        return res.json(computeDemoProjectInsights(
          req.params.projectId,
          userId
        ));
      }

      await requireProjectAccess(
        userId,
        req.params.projectId,
        "viewer"
      );

      const insights = await computeProjectInsights(
        req.params.projectId,
        userId
      );

      res.json(insights);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * Get latest persisted insights.
 */
router.get(
  "/projects/:projectId",
  async (req, res, next) => {
    try {
      const userId = getUserId(req);

      if (req.isDemoMode) {
        requireDemoProjectAccess(userId, req.params.projectId, "viewer");
        return res.json(getDemoProjectInsights(
          req.params.projectId,
          userId
        ));
      }

      await requireProjectAccess(
        userId,
        req.params.projectId,
        "viewer"
      );

      const insights = await getProjectInsights(req.params.projectId);

      res.json(insights);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
