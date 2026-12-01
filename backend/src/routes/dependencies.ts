import { Router } from "express";
import { getUserId } from "../utils/auth";
import {
  createDemoDependency,
  deleteDemoDependency,
  listDemoDependencyDetails,
  validateDemoTaskAccess,
} from "../services/demoDataService";
import {
  createDep,
  deleteDep,
  listTaskDependencies
} from "../services/dependencyService";

const router = Router();


router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { blockingTaskId, blockedTaskId } = req.body;
    if (req.isDemoMode) {
      validateDemoTaskAccess(userId, blockingTaskId);
      validateDemoTaskAccess(userId, blockedTaskId);
      return res.status(201).json(
        createDemoDependency(blockingTaskId, blockedTaskId, userId)
      );
    }
    const dep = await createDep(blockingTaskId, blockedTaskId, userId);
    res.status(201).json(dep);
  } catch (err) {
    next(err);
  }
});

router.get("/task/:taskId/details", async (req, res, next) => {
  try {
    const userId = getUserId(req);

    if (req.isDemoMode) {
      validateDemoTaskAccess(userId, req.params.taskId);
      return res.json(listDemoDependencyDetails(req.params.taskId));
    }

    const dependencies = await listTaskDependencies(
      req.params.taskId,
      userId
    );

    res.json(dependencies);
  } catch (err) {
    next(err);
  }
});

router.delete("/:depId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      deleteDemoDependency(req.params.depId);
      return res.status(204).send();
    }
    await deleteDep(req.params.depId, userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
