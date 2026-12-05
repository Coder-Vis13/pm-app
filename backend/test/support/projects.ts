import type { Project, Section, Task } from "../../src/types/database";
import type { TestApi } from "./api";
import { json, sendJson } from "./http";
import type { TestUser } from "./users";

export interface TestProject {
  workspaceId: string;
  projectId: string;
  /** The Project's one Section, "To do". */
  sectionId: string;
}

/** Creates a Project named `name` with no Sections in `user`'s first Workspace, via the API. */
export async function createEmptyProject(
  api: TestApi,
  user: TestUser,
  name: string
): Promise<Omit<TestProject, "sectionId"> & { project: Project }> {
  const [workspace] = await json(await api.requestAs(user, "/api/workspaces"), 200);
  const project: Project = await json(
    await api.requestAs(user, "/api/projects", sendJson("POST", { name, workspaceId: workspace.id })),
    201
  );
  return { workspaceId: workspace.id, projectId: project.id, project };
}

/** Creates a Project named `name` with one Section in `user`'s first Workspace, via the API. */
export async function createProject(api: TestApi, user: TestUser, name: string): Promise<TestProject> {
  const { workspaceId, projectId } = await createEmptyProject(api, user, name);
  const section = await createSectionIn(api, user, projectId, "To do");
  return { workspaceId, projectId, sectionId: section.id };
}

/** Creates a Section named `name` at the end of `projectId`, via the API. */
export async function createSectionIn(api: TestApi, user: TestUser, projectId: string, name: string): Promise<Section> {
  return json(await api.requestAs(user, `/api/projects/${projectId}/sections`, sendJson("POST", { name })), 201);
}

/** Lists `projectId`'s Sections in order, via the API. */
export async function listSections(api: TestApi, user: TestUser, projectId: string): Promise<Section[]> {
  return json(await api.requestAs(user, `/api/projects/${projectId}/sections`), 200);
}

/** Soft-deletes Section `sectionId` of `projectId` via the API and returns the response. */
export async function deleteSection(api: TestApi, user: TestUser, projectId: string, sectionId: string) {
  return api.requestAs(user, `/api/projects/${projectId}/sections/${sectionId}`, { method: "DELETE" });
}

/** Creates a Task titled `title` in `project`'s Section, via the API. */
export async function createTaskIn(
  api: TestApi,
  user: TestUser,
  project: Pick<TestProject, "projectId" | "sectionId">,
  title: string
): Promise<Task> {
  return json(
    await api.requestAs(
      user,
      `/api/tasks/project/${project.projectId}`,
      sendJson("POST", { title, sectionId: project.sectionId })
    ),
    201
  );
}

/** Lists `projectId`'s Tasks, Subtasks included, via the API. */
export async function listTasks(api: TestApi, user: TestUser, projectId: string): Promise<Task[]> {
  return json(await api.requestAs(user, `/api/tasks/project/${projectId}`), 200);
}

/** Soft-deletes `task` via the API and returns the response. */
export async function deleteTask(api: TestApi, user: TestUser, task: Pick<Task, "id" | "updated_at">) {
  return api.requestAs(user, `/api/tasks/${task.id}`, sendJson("DELETE", { expectedUpdatedAt: task.updated_at }));
}
