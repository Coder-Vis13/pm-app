import { Router } from "express";
import { getUserId } from "../utils/auth";
import {
  createWorkspace,
  deleteWorkspace,
  getWorkspaceById,
  listWorkspaces,
  updateWorkspace,
} from "../services/workspaceService";
import {
  createDemoWorkspace,
  deleteDemoWorkspace,
  listDemoWorkspaces,
  requireDemoWorkspaceAccess,
  updateDemoWorkspace,
} from "../services/demoDataService";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.json(listDemoWorkspaces(userId));
    }
    const workspaces = await listWorkspaces(userId);
    res.json(workspaces);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.status(201).json(createDemoWorkspace(userId, req.body.name));
    }
    const workspace = await createWorkspace(userId, req.body.name);
    res.status(201).json(workspace);
  } catch (err) {
    next(err);
  }
});

router.get("/:workspaceId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.json(requireDemoWorkspaceAccess(userId, req.params.workspaceId));
    }
    const workspace = await getWorkspaceById(req.params.workspaceId, userId);
    res.json(workspace);
  } catch (err) {
    next(err);
  }
});

router.patch("/:workspaceId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.json(updateDemoWorkspace(req.params.workspaceId, userId, req.body.name));
    }
    const workspace = await updateWorkspace(
      req.params.workspaceId,
      userId,
      req.body.name
    );
    res.json(workspace);
  } catch (err) {
    next(err);
  }
});

router.delete("/:workspaceId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      deleteDemoWorkspace(req.params.workspaceId, userId);
      return res.status(204).send();
    }
    await deleteWorkspace(req.params.workspaceId, userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
