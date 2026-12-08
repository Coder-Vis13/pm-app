import { Router } from "express";
import { getUserId } from "../utils/auth";
import { requireProjectAccess } from "../services/accessService";
import {
  computeProjectInsights,
  getProjectInsights,
} from "../services/insightsService";

const router = Router();

/**
 * Compute a fresh snapshot of AI insights.
 */
router.post(
  "/projects/:projectId/compute",
  async (req, res, next) => {
    try {
      const userId = getUserId(req);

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
 * Get the latest Insights, recomputing and storing them when none are stored,
 * the newest is 15 minutes old or more, or a Task has changed since (§5.9, IC-7).
 */
router.get(
  "/projects/:projectId",
  async (req, res, next) => {
    try {
      const userId = getUserId(req);

      await requireProjectAccess(
        userId,
        req.params.projectId,
        "viewer"
      );

      const insights = await getProjectInsights(req.params.projectId, userId);

      res.json(insights);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
