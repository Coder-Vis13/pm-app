import { Router } from "express";
import { getUserId } from "../utils/auth";
import {
  createProject,
  deleteProject,
  getProjectById,
  listProjects,
  updateProject,
} from "../services/projectService";
import {
  addProjectMember,
  removeUserFromProject,
  listProjectMembers,
} from "../services/membershipService";
import {
  addDemoProjectMember,
  createDemoProject,
  deleteDemoProject,
  listDemoProjectMembers,
  listDemoProjects,
  removeDemoProjectMember,
  requireDemoProjectAccess,
  updateDemoProject,
} from "../services/demoDataService";

const router = Router();

router.post("/", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { name, workspaceId, description } = req.body;
    if (req.isDemoMode) {
      return res
        .status(201)
        .json(createDemoProject(name, workspaceId, userId, description));
    }
    const project = await createProject({ name, workspaceId, userId, description });
    res.status(201).json(project);
  } catch (err) {
    next(err);
  }
});

router.get("/workspace/:workspaceId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.json(listDemoProjects(req.params.workspaceId));
    }
    const projects = await listProjects(req.params.workspaceId, userId);
    res.json(projects);
  } catch (err) {
    next(err);
  }
});

router.get("/:projectId/members", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      requireDemoProjectAccess(userId, req.params.projectId, "viewer");
      return res.json(listDemoProjectMembers(req.params.projectId));
    }

    const members = await listProjectMembers(
      req.params.projectId,
      userId
    );

    res.json(members);
  } catch (err) {
    next(err);
  }
});

router.get("/:projectId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.json(requireDemoProjectAccess(userId, req.params.projectId, "viewer"));
    }
    const project = await getProjectById(req.params.projectId, userId);
    res.json(project);
  } catch (err) {
    next(err);
  }
});

router.patch("/:projectId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      return res.json(updateDemoProject(req.params.projectId, userId, {
        name: req.body.name,
        description: req.body.description,
      }));
    }
    const project = await updateProject(req.params.projectId, userId, {
      name: req.body.name,
      description: req.body.description,
    });
    res.json(project);
  } catch (err) {
    next(err);
  }
});

router.delete("/:projectId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      deleteDemoProject(req.params.projectId, userId);
      return res.status(204).send();
    }
    await deleteProject(req.params.projectId, userId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post("/:projectId/members", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const { memberUserId, role } = req.body;
    if (req.isDemoMode) {
      return res.status(201).json(
        addDemoProjectMember(
          req.params.projectId,
          userId,
          memberUserId,
          role ?? "viewer"
        )
      );
    }
    const member = await addProjectMember(
      req.params.projectId,
      userId,
      memberUserId,
      role ?? "viewer"
    );
    res.status(201).json(member);
  } catch (err) {
    next(err);
  }
});

router.delete("/:projectId/members/:memberUserId", async (req, res, next) => {
  try {
    const userId = getUserId(req);
    if (req.isDemoMode) {
      removeDemoProjectMember(
        req.params.projectId,
        userId,
        req.params.memberUserId
      );
      return res.status(204).send();
    }
    const { requireProjectAccess } = await import("../services/accessService");
    await requireProjectAccess(userId, req.params.projectId, "admin");
    await removeUserFromProject(req.params.memberUserId, req.params.projectId);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
