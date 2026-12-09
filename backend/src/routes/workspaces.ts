import { Router } from "express";
import { getUserId } from "../utils/auth";
import {
  changeWorkspaceMemberRole,
  createWorkspace,
  deleteWorkspace,
  getWorkspaceById,
  listWorkspaceMembers,
  listWorkspaces,
  removeWorkspaceMember,
  updateWorkspace,
} from "../services/workspaceService";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const workspaces = await listWorkspaces(userId);
    res.json(workspaces);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const workspace = await createWorkspace(userId, req.body.name);
    res.status(201).json(workspace);
  } catch (err) {
    next(err);
  }
});

router.get("/:workspaceId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const workspace = await getWorkspaceById(req.params.workspaceId, userId);
    res.json(workspace);
  } catch (err) {
    next(err);
  }
});

router.get("/:workspaceId/members", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const members = await listWorkspaceMembers(req.params.workspaceId, userId);
    res.json(members);
  } catch (err) {
    next(err);
  }
});

router.patch("/:workspaceId/members/:memberUserId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const member = await changeWorkspaceMemberRole(
      req.params.workspaceId,
      userId,
      req.params.memberUserId,
      req.body.role
    );
    res.json(member);
  } catch (err) {
    next(err);
  }
});

router.delete("/:workspaceId/members/:memberUserId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    await removeWorkspaceMember(req.params.workspaceId, userId, req.params.memberUserId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.patch("/:workspaceId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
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
    await deleteWorkspace(req.params.workspaceId, userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
