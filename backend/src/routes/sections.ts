import { Router } from "express";
import { getUserId } from "../utils/auth";
import {
  createSection,
  deleteSection,
  listSections,
  updateSection,
} from "../services/sectionService";
import {
  createDemoSection,
  deleteDemoSection,
  listDemoSections,
  updateDemoSection,
} from "../services/demoDataService";

const router = Router({ mergeParams: true });

router.get("/", async (req, res, next) => {
  try {
    const { projectId } = req.params as { projectId: string };
    if (req.isDemoMode) {
      return res.json(listDemoSections(projectId));
    }
    const sections = await listSections(projectId, getUserId(req));
    res.json(sections);
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { projectId } = req.params as { projectId: string };
    if (req.isDemoMode) {
      return res.status(201).json(
        createDemoSection(projectId, getUserId(req), req.body.name)
      );
    }
    const section = await createSection(projectId, getUserId(req), req.body.name);
    res.status(201).json(section);
  } catch (err) {
    next(err);
  }
});

router.patch("/:sectionId", async (req, res, next) => {
  try {
    const { projectId, sectionId } = req.params as {
      projectId: string;
      sectionId: string;
    };
    if (req.isDemoMode) {
      return res.json(updateDemoSection(sectionId, projectId, getUserId(req), {
        name: req.body.name,
        description: req.body.description,
        position: req.body.position,
      }));
    }
    const section = await updateSection(sectionId, projectId, getUserId(req), {
      name: req.body.name,
      description: req.body.description,
      position: req.body.position,
    });
    res.json(section);
  } catch (err) {
    next(err);
  }
});

router.delete("/:sectionId", async (req, res, next) => {
  try {
    const { projectId, sectionId } = req.params as {
      projectId: string;
      sectionId: string;
    };
    if (req.isDemoMode) {
      deleteDemoSection(sectionId, projectId, getUserId(req));
      return res.status(204).send();
    }
    await deleteSection(sectionId, projectId, getUserId(req));
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
