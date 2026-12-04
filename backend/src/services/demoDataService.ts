import { randomUUID } from "crypto";
import { AppError, assertFound } from "../lib/errors";
import {
  AppUser,
  AssigneeEvent,
  MyTask,
  Project,
  ProjectMember,
  RoleType,
  Section,
  SectionTask,
  SectionTaskSummary,
  StatusType,
  Task,
  TaskAssignee,
  TaskDep,
  TaskHistory,
  TaskImpact,
  Workspace,
} from "../types/database";
import { DemoData, getDemoData } from "../demo/demoData";
import { getBlockedTasks, getTransitiveDependents } from "../utils/graph";
import {
  buildTaskDependencyDetails,
  DependencyTaskInfo,
} from "./dependencyService";

const ROLE_RANK: Record<RoleType, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
};

export interface DemoTaskAssignee extends TaskAssignee {
  app_user: AppUser | null;
}

export interface DemoProjectMember extends ProjectMember {
  app_user: AppUser | null;
}

export interface CreateDemoTaskInput {
  title: string;
  projectId: string;
  sectionId: string;
  userId: string;
  description?: string;
  priority?: Task["priority"];
  startDate?: string;
  dueDate?: string;
  parentTaskId?: string;
  status?: StatusType;
}

export interface UpdateDemoTaskInput {
  title?: string;
  description?: string;
  priority?: Task["priority"];
  startDate?: string | null;
  dueDate?: string | null;
  sectionId?: string;
  delayCauseId?: string | null;
  expectedUpdatedAt: string;
}

// Returns the live in-memory state shared by demo requests.
export function getDemoStore(): DemoData {
  return getDemoData();
}

// Finds a workspace by ID.
export function findDemoWorkspace(workspaceId: string): Workspace | null {
  return getDemoData().workspaces.find((workspace) => workspace.id === workspaceId) ?? null;
}

// Finds an active project by ID.
export function findDemoProject(projectId: string): Project | null {
  return getDemoData().projects.find(
    (project) => project.id === projectId && !project.is_deleted
  ) ?? null;
}

// Finds an active section by ID.
export function findDemoSection(sectionId: string): Section | null {
  return getDemoData().sections.find(
    (section) => section.id === sectionId && !section.is_deleted
  ) ?? null;
}

// Finds an active task by ID.
export function findDemoTask(taskId: string): Task | null {
  return getDemoData().tasks.find(
    (task) => task.id === taskId && !task.is_deleted
  ) ?? null;
}

// Lists workspaces in the demo store.
export function listDemoWorkspaces(userId?: string): Workspace[] {
  return [...getDemoData().workspaces]
    .filter((workspace) => !userId || hasDemoWorkspaceAccess(userId, workspace.id))
    .sort((a, b) =>
    a.created_at.localeCompare(b.created_at)
    );
}

// Checks workspace ownership or membership.
export function hasDemoWorkspaceAccess(
  userId: string,
  workspaceId: string
): boolean {
  const workspace = findDemoWorkspace(workspaceId);
  if (!workspace) return false;
  if (workspace.owner_user_id === userId) return true;

  return getDemoData().workspaceMembers.some(
    (member) =>
      member.workspace_id === workspaceId && member.user_id === userId
  );
}

// Requires access to a workspace.
export function requireDemoWorkspaceAccess(
  userId: string,
  workspaceId: string
): Workspace {
  const workspace = assertFound(findDemoWorkspace(workspaceId), "Workspace");
  if (!hasDemoWorkspaceAccess(userId, workspaceId)) {
    throw new AppError("You do not have access to this workspace", 403);
  }
  return workspace;
}

// Requires a minimum role in a project or its workspace.
export function requireDemoProjectAccess(
  userId: string,
  projectId: string,
  minimumRole: RoleType = "viewer"
): Project {
  const project = assertFound(findDemoProject(projectId), "Project");
  const member = getDemoData().projectMembers.find(
    (row) => row.project_id === projectId && row.user_id === userId
  );
  const role = member?.role ??
    (project.workspace_id && hasDemoWorkspaceAccess(userId, project.workspace_id)
      ? "viewer"
      : null);

  if (!role || ROLE_RANK[role] < ROLE_RANK[minimumRole]) {
    throw new AppError("You do not have access to this project", 403);
  }
  return project;
}

// Returns the user's workspace role; the owner always counts as admin.
export function getDemoWorkspaceRole(
  userId: string,
  workspaceId: string
): RoleType | null {
  const workspace = findDemoWorkspace(workspaceId);
  if (!workspace) return null;
  if (workspace.owner_user_id === userId) return "admin";
  return (
    getDemoData().workspaceMembers.find(
      (member) =>
        member.workspace_id === workspaceId && member.user_id === userId
    )?.role ?? null
  );
}

// Requires project admin or workspace admin (to manage members or delete the project).
export function requireDemoProjectManager(
  userId: string,
  projectId: string
): Project {
  const project = assertFound(findDemoProject(projectId), "Project");
  const member = getDemoData().projectMembers.find(
    (row) => row.project_id === projectId && row.user_id === userId
  );
  if (member?.role === "admin") return project;
  if (
    project.workspace_id &&
    getDemoWorkspaceRole(userId, project.workspace_id) === "admin"
  ) {
    return project;
  }
  throw new AppError(
    "Only a Project Admin or Workspace Admin can manage this project",
    403
  );
}

// Requires viewer access to a task's project.
export function validateDemoTaskAccess(userId: string, taskId: string): Task {
  const task = assertFound(findDemoTask(taskId), "Task");
  if (!task.project_id) throw new AppError("Task has no project", 400);
  requireDemoProjectAccess(userId, task.project_id, "viewer");
  return task;
}

// Lists active projects in a workspace.
export function listDemoProjects(workspaceId: string): Project[] {
  return getDemoData().projects
    .filter(
      (project) =>
        project.workspace_id === workspaceId && !project.is_deleted
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

// Lists active sections in a project.
export function listDemoSections(projectId: string): Section[] {
  return getDemoData().sections
    .filter(
      (section) => section.project_id === projectId && !section.is_deleted
    )
    .sort((a, b) => a.position - b.position);
}

// Lists active tasks in a project.
export function listDemoTasks(projectId: string): Task[] {
  return getDemoData().tasks
    .filter((task) => task.project_id === projectId && !task.is_deleted)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
}

// Builds a section summary from active demo tasks.
export function getDemoSectionTaskSummary(
  projectId: string,
  sectionId: string
): SectionTaskSummary {
  const tasks = listDemoTasks(projectId).filter(
    (task) => task.section_id === sectionId
  );
  const byStatus: Record<StatusType, number> = {
    to_do: 0,
    in_progress: 0,
    waiting: 0,
    blocked: 0,
    done: 0,
  };

  for (const task of tasks) byStatus[task.status] += 1;

  const total = tasks.length;
  const completed = byStatus.done;
  return {
    sectionId,
    total,
    completed,
    remaining: total - completed,
    byStatus,
    progressPercent: total > 0 ? Math.round((completed / total) * 100) : 0,
  };
}

// Lists active tasks assigned to a user with project context.
export function listDemoMyTasks(userId: string): MyTask[] {
  const data = getDemoData();
  const assignedTaskIds = new Set(
    data.taskAssignees
      .filter((assignee) => assignee.user_id === userId)
      .map((assignee) => assignee.task_id)
  );

  return data.tasks
    .filter((task) => assignedTaskIds.has(task.id) && !task.is_deleted)
    .sort((a, b) => {
      if (!a.due_date && !b.due_date) return (a.position ?? 0) - (b.position ?? 0);
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    })
    .map((task) => {
      const sectionTask = toSectionTask(task);
      const project = data.projects.find((item) => item.id === task.project_id && !item.is_deleted);
      const section = data.sections.find((item) => item.id === task.section_id && !item.is_deleted);
      return {
        ...sectionTask,
        project: project ? { id: project.id, name: project.name } : null,
        section: section ? { id: section.id, name: section.name } : null,
      };
    });
}

// Calculates dependency impact without contacting Supabase.
export function getDemoTaskImpact(taskId: string): TaskImpact {
  const task = assertFound(findDemoTask(taskId), "Task");
  const projectTaskIds = new Set(listDemoTasks(task.project_id ?? "").map((item) => item.id));
  const dependencies = getDemoData().taskDependencies.filter(
    (dependency) =>
      projectTaskIds.has(dependency.blocking_task_id ?? "") &&
      projectTaskIds.has(dependency.blocked_task_id ?? "")
  );
  const direct = getBlockedTasks(task.id, dependencies);
  const all = getTransitiveDependents(task.id, dependencies);
  const tasksById = new Map(listDemoTasks(task.project_id ?? "").map((item) => [item.id, item]));
  const blockedDependents = [...all].filter((id) => {
    const dependent = tasksById.get(id);
    return dependent?.status === "blocked" || dependent?.status === "waiting";
  }).length;

  return {
    taskId,
    directDependents: direct.length,
    totalDependents: all.size,
    blockedDependents,
  };
}

// Creates a workspace and adds its owner as an admin member.
export function createDemoWorkspace(userId: string, name: string): Workspace {
  const now = new Date().toISOString();
  const workspace: Workspace = {
    id: randomUUID(),
    name,
    owner_user_id: userId,
    created_at: now,
  };
  const data = getDemoData();
  data.workspaces.push(workspace);
  data.workspaceMembers.push({
    id: randomUUID(),
    workspace_id: workspace.id,
    user_id: userId,
    role: "admin",
    created_at: now,
  });
  return workspace;
}

// Updates a workspace owned by the acting user.
export function updateDemoWorkspace(
  workspaceId: string,
  userId: string,
  name: string
): Workspace {
  const workspace = requireDemoWorkspaceAccess(userId, workspaceId);
  if (workspace.owner_user_id !== userId) {
    throw new AppError("Only the workspace owner can perform this action", 403);
  }
  workspace.name = name;
  return workspace;
}

// Deletes an empty workspace from the demo store.
export function deleteDemoWorkspace(workspaceId: string, userId: string): void {
  const workspace = requireDemoWorkspaceAccess(userId, workspaceId);
  if (workspace.owner_user_id !== userId) {
    throw new AppError("Only the workspace owner can perform this action", 403);
  }
  if (getDemoData().projects.some((project) => project.workspace_id === workspaceId && !project.is_deleted)) {
    throw new AppError("Cannot delete workspace with active projects", 400);
  }
  const data = getDemoData();
  data.workspaces.splice(data.workspaces.indexOf(workspace), 1);
  data.workspaceMembers = data.workspaceMembers.filter(
    (member) => member.workspace_id !== workspaceId
  );
}

// Creates a project and adds its creator as an admin.
export function createDemoProject(
  name: string,
  workspaceId: string,
  userId: string,
  description?: string
): Project {
  requireDemoWorkspaceAccess(userId, workspaceId);
  const project: Project = {
    id: randomUUID(),
    name,
    description: description ?? null,
    workspace_id: workspaceId,
    created_by: userId,
    created_at: new Date().toISOString(),
    deleted_at: null,
    is_deleted: false,
  };
  const data = getDemoData();
  data.projects.push(project);
  data.projectMembers.push({
    id: randomUUID(),
    project_id: project.id,
    user_id: userId,
    role: "admin",
  });
  return project;
}

// Updates an editable project.
export function updateDemoProject(
  projectId: string,
  userId: string,
  updates: { name?: string; description?: string | null }
): Project {
  const project = requireDemoProjectAccess(userId, projectId, "editor");
  if (updates.name !== undefined) project.name = updates.name;
  if (updates.description !== undefined) project.description = updates.description;
  return project;
}

// Soft-deletes a project and its child records.
export function deleteDemoProject(projectId: string, userId: string): void {
  const project = requireDemoProjectManager(userId, projectId);
  const now = new Date().toISOString();
  const data = getDemoData();
  project.is_deleted = true;
  project.deleted_at = now;

  for (const section of data.sections) {
    if (section.project_id === projectId) {
      section.is_deleted = true;
      section.deleted_at = now;
    }
  }
  for (const task of data.tasks) {
    if (task.project_id === projectId) {
      task.is_deleted = true;
      task.deleted_at = now;
    }
  }
}

// Adds or updates a project member.
export function addDemoProjectMember(
  projectId: string,
  actorId: string,
  userId: string,
  role: RoleType
): ProjectMember {
  requireDemoProjectManager(actorId, projectId);
  if (!getDemoData().appUsers.some((user) => user.id === userId)) {
    throw new AppError("User not found", 404);
  }
  const data = getDemoData();
  const existing = data.projectMembers.find(
    (member) => member.project_id === projectId && member.user_id === userId
  );
  if (existing) {
    existing.role = role;
    return existing;
  }
  const member = { id: randomUUID(), project_id: projectId, user_id: userId, role };
  data.projectMembers.push(member);
  return member;
}

// Removes a project member and their project task assignments.
export function removeDemoProjectMember(
  projectId: string,
  actorId: string,
  userId: string
): void {
  requireDemoProjectManager(actorId, projectId);
  const data = getDemoData();
  data.projectMembers = data.projectMembers.filter(
    (member) => !(member.project_id === projectId && member.user_id === userId)
  );
  const taskIds = new Set(
    data.tasks
      .filter((task) => task.project_id === projectId)
      .map((task) => task.id)
  );
  data.taskAssignees = data.taskAssignees.filter(
    (assignee) =>
      assignee.user_id !== userId || !taskIds.has(assignee.task_id ?? "")
  );
}

// Creates a project section at the end of the section list.
export function createDemoSection(
  projectId: string,
  userId: string,
  name: string
): Section {
  requireDemoProjectAccess(userId, projectId, "editor");
  const data = getDemoData();
  const position = data.sections
    .filter((section) => section.project_id === projectId && !section.is_deleted)
    .reduce((highest, section) => Math.max(highest, section.position), 0) + 1;
  const section: Section = {
    id: randomUUID(),
    project_id: projectId,
    name,
    description: null,
    position,
    created_at: new Date().toISOString(),
    deleted_at: null,
    is_deleted: false,
  };
  data.sections.push(section);
  return section;
}

// Updates an editable project section.
export function updateDemoSection(
  sectionId: string,
  projectId: string,
  userId: string,
  updates: { name?: string; description?: string | null; position?: number }
): Section {
  requireDemoProjectAccess(userId, projectId, "editor");
  const section = assertFound(findDemoSection(sectionId), "Section");
  if (section.project_id !== projectId) {
    throw new AppError("Section does not belong to this project", 400);
  }
  if (updates.name !== undefined) section.name = updates.name;
  if (updates.description !== undefined) section.description = updates.description;
  if (updates.position !== undefined) section.position = updates.position;
  return section;
}

// Soft-deletes a section and detaches its tasks.
export function deleteDemoSection(
  sectionId: string,
  projectId: string,
  userId: string
): void {
  requireDemoProjectAccess(userId, projectId, "editor");
  const section = assertFound(findDemoSection(sectionId), "Section");
  if (section.project_id !== projectId) {
    throw new AppError("Section does not belong to this project", 400);
  }
  section.is_deleted = true;
  section.deleted_at = new Date().toISOString();
  for (const task of getDemoData().tasks) {
    if (task.section_id === sectionId) task.section_id = null;
  }
}

// Lists active top-level tasks in a section.
export function listDemoSectionTasks(
  projectId: string,
  sectionId: string,
  status?: StatusType
): SectionTask[] {
  return listDemoTasks(projectId)
    .filter(
      (task) =>
        task.section_id === sectionId &&
        task.parent_task_id === null &&
        (status === undefined || task.status === status)
    )
    .map((task) => toSectionTask(task));
}

// Lists active subtasks for a parent task.
export function listDemoSubtasks(parentTaskId: string): SectionTask[] {
  const parent = assertFound(findDemoTask(parentTaskId), "Task");
  return getDemoData().tasks
    .filter(
      (task) =>
        task.parent_task_id === parentTaskId &&
        task.project_id === parent.project_id &&
        !task.is_deleted
    )
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((task) => toSectionTask(task));
}

// Adds task relations and counts to a section task.
function toSectionTask(task: Task): SectionTask {
  const data = getDemoData();
  const assignees = data.taskAssignees.filter(
    (assignee) => assignee.task_id === task.id
  ).map((assignee) => ({
    ...assignee,
    app_user:
      data.appUsers.find((user) => user.id === assignee.user_id) ?? null,
  }));
  const dependencyCount = data.taskDependencies.filter(
    (dependency) =>
      dependency.blocking_task_id === task.id ||
      dependency.blocked_task_id === task.id
  ).length;
  const subtaskCount = data.tasks.filter(
    (subtask) => subtask.parent_task_id === task.id && !subtask.is_deleted
  ).length;

  return { ...task, assignees, dependencyCount, subtaskCount };
}

// Lists task assignees with their user records.
export function listDemoAssignees(taskId: string): DemoTaskAssignee[] {
  const data = getDemoData();
  return data.taskAssignees
    .filter((assignee) => assignee.task_id === taskId)
    .map((assignee) => ({
      ...assignee,
      app_user:
        data.appUsers.find((user) => user.id === assignee.user_id) ?? null,
    }));
}

// Lists project members with their user records.
export function listDemoProjectMembers(projectId: string): DemoProjectMember[] {
  const data = getDemoData();
  return data.projectMembers
    .filter((member) => member.project_id === projectId)
    .map((member) => ({
      ...member,
      app_user:
        data.appUsers.find((user) => user.id === member.user_id) ?? null,
    }));
}

// Lists history rows for a task in chronological order.
export function listDemoTaskHistory(taskId: string): TaskHistory[] {
  return getDemoData().taskHistory
    .filter((history) => history.task_id === taskId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// Lists history rows for active tasks in a project.
export function listDemoProjectHistory(projectId: string): TaskHistory[] {
  const taskIds = new Set(listDemoTasks(projectId).map((task) => task.id));
  return getDemoData().taskHistory
    .filter((history) => taskIds.has(history.task_id))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// Lists assignee events for a task in chronological order.
export function listDemoTaskAssigneeEvents(taskId: string): AssigneeEvent[] {
  return getDemoData().assigneeEvents
    .filter((event) => event.task_id === taskId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// Lists assignee events for a project in chronological order.
export function listDemoProjectAssigneeEvents(projectId: string): AssigneeEvent[] {
  return getDemoData().assigneeEvents
    .filter((event) => event.project_id === projectId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

// Lists dependencies attached to a task.
export function listDemoTaskDependencies(taskId: string): TaskDep[] {
  return getDemoData().taskDependencies.filter(
    (dependency) =>
      dependency.blocking_task_id === taskId ||
      dependency.blocked_task_id === taskId
  );
}

// Builds the same enriched dependency response used by the database path.
export function listDemoDependencyDetails(taskId: string) {
  const currentTask = assertFound(findDemoTask(taskId), "Task");
  const relatedTaskIds = new Set(
    listDemoTaskDependencies(taskId).flatMap((dependency) => [
      dependency.blocking_task_id,
      dependency.blocked_task_id,
    ])
  );
  const tasks = getDemoData().tasks.filter(
    (task) => relatedTaskIds.has(task.id) || task.id === currentTask.id
  ) as DependencyTaskInfo[];

  return buildTaskDependencyDetails(
    listDemoTaskDependencies(taskId),
    tasks,
    currentTask as DependencyTaskInfo
  );
}

// Lists dependencies whose tasks are both in a project.
export function listDemoProjectDependencies(projectId: string): TaskDep[] {
  const taskIds = new Set(listDemoTasks(projectId).map((task) => task.id));
  return getDemoData().taskDependencies.filter(
    (dependency) =>
      taskIds.has(dependency.blocking_task_id ?? "") &&
      taskIds.has(dependency.blocked_task_id ?? "")
  );
}

// Creates a task and records its initial history row.
export function createDemoTask(input: CreateDemoTaskInput): Task {
  const project = assertFound(findDemoProject(input.projectId), "Project");
  const section = assertFound(findDemoSection(input.sectionId), "Section");
  if (section.project_id !== project.id) {
    throw new AppError("Section does not belong to this project", 400);
  }

  if (input.parentTaskId) {
    const parent = assertFound(findDemoTask(input.parentTaskId), "Parent task");
    if (parent.project_id !== project.id || parent.section_id !== section.id) {
      throw new AppError("Parent task must belong to the same project and section", 400);
    }
    if (parent.parent_task_id) {
      throw new AppError("Subtasks cannot have their own subtasks", 400);
    }
  }

  const now = new Date().toISOString();
  const task: Task = {
    id: randomUUID(),
    title: input.title,
    description: input.description ?? null,
    project_id: project.id,
    section_id: section.id,
    delay_cause_id: null,
    parent_task_id: input.parentTaskId ?? null,
    priority: input.priority ?? "medium",
    start_date: input.startDate ?? null,
    due_date: input.dueDate ?? null,
    position: nextTaskPosition(section.id),
    created_by: input.userId,
    created_at: now,
    updated_at: now,
    updated_by: input.userId,
    deleted_at: null,
    is_deleted: false,
    status: input.status ?? "to_do",
    version: 1,
  };

  getDemoData().tasks.push(task);
  appendTaskHistory(task);
  return task;
}

// Creates a subtask using the parent's project and section.
export function createDemoSubtask(
  parentTaskId: string,
  userId: string,
  input: Omit<
    CreateDemoTaskInput,
    "projectId" | "sectionId" | "userId" | "parentTaskId"
  >
): Task {
  const parent = assertFound(findDemoTask(parentTaskId), "Parent task");
  if (!parent.project_id || !parent.section_id) {
    throw new AppError("Parent task is missing project or section information", 400);
  }

  const subtask = createDemoTask({
    ...input,
    projectId: parent.project_id,
    sectionId: parent.section_id,
    userId,
    parentTaskId,
  });
  const parentAssignee = getDemoData().taskAssignees.find(
    (assignee) => assignee.task_id === parentTaskId
  );

  if (parentAssignee?.user_id) {
    getDemoData().taskAssignees.push({
      id: randomUUID(),
      task_id: subtask.id,
      user_id: parentAssignee.user_id,
    });
  }

  return subtask;
}

// Updates editable task fields after checking the expected timestamp.
export function updateDemoTask(
  taskId: string,
  userId: string,
  updates: UpdateDemoTaskInput
): Task {
  const task = assertFound(findDemoTask(taskId), "Task");
  assertExpectedUpdatedAt(task, updates.expectedUpdatedAt);

  if (updates.sectionId !== undefined) {
    const section = assertFound(findDemoSection(updates.sectionId), "Section");
    if (section.project_id !== task.project_id) {
      throw new AppError("Section does not belong to this project", 400);
    }
    task.section_id = updates.sectionId;
  }
  if (updates.title !== undefined) task.title = updates.title;
  if (updates.description !== undefined) task.description = updates.description;
  if (updates.priority !== undefined) task.priority = updates.priority;
  if (updates.startDate !== undefined) task.start_date = updates.startDate;
  if (updates.dueDate !== undefined) task.due_date = updates.dueDate;
  if (updates.delayCauseId !== undefined) task.delay_cause_id = updates.delayCauseId;

  touchTask(task, userId);
  appendTaskHistory(task);
  return task;
}

// Updates a task status after checking the expected timestamp.
export function updateDemoTaskStatus(
  taskId: string,
  userId: string,
  status: StatusType,
  expectedUpdatedAt: string
): Task {
  const task = assertFound(findDemoTask(taskId), "Task");
  assertExpectedUpdatedAt(task, expectedUpdatedAt);
  task.status = status;
  touchTask(task, userId);
  appendTaskHistory(task);
  return task;
}

// Soft-deletes a task after checking the expected timestamp.
export function deleteDemoTask(
  taskId: string,
  userId: string,
  expectedUpdatedAt: string
): void {
  const task = assertFound(findDemoTask(taskId), "Task");
  assertExpectedUpdatedAt(task, expectedUpdatedAt);
  const now = new Date().toISOString();
  task.is_deleted = true;
  task.deleted_at = now;
  task.updated_at = now;
  task.updated_by = userId;
  task.version += 1;
  appendTaskHistory(task);
}

// Adds an assignee and records the ownership event.
export function addDemoAssignee(
  taskId: string,
  userId: string,
  assigneeId: string,
  expectedUpdatedAt: string
): { assignee: TaskAssignee; updatedAt: string } {
  const task = assertFound(findDemoTask(taskId), "Task");
  const data = getDemoData();
  assertExpectedUpdatedAt(task, expectedUpdatedAt);

  if (!data.appUsers.some((user) => user.id === assigneeId)) {
    throw new AppError("User not found", 404);
  }
  if (data.taskAssignees.some(
    (row) => row.task_id === taskId && row.user_id === assigneeId
  )) {
    throw new AppError("User is already assigned to this task", 400);
  }

  touchTask(task, userId);
  const assignee = { id: randomUUID(), task_id: taskId, user_id: assigneeId };
  data.taskAssignees.push(assignee);
  appendAssigneeEvent(task, assigneeId, "assignee_added", userId);
  return { assignee, updatedAt: task.updated_at };
}

// Removes an assignee and records the ownership event.
export function removeDemoAssignee(
  taskId: string,
  userId: string,
  assigneeId: string,
  expectedUpdatedAt: string
): { taskId: string; updatedAt: string } {
  const task = assertFound(findDemoTask(taskId), "Task");
  const data = getDemoData();
  assertExpectedUpdatedAt(task, expectedUpdatedAt);
  const index = data.taskAssignees.findIndex(
    (row) => row.task_id === taskId && row.user_id === assigneeId
  );

  touchTask(task, userId);
  if (index >= 0) {
    data.taskAssignees.splice(index, 1);
    appendAssigneeEvent(task, assigneeId, "assignee_removed", userId);
  }

  return { taskId, updatedAt: task.updated_at };
}

// Creates a dependency after enforcing basic graph integrity.
export function createDemoDependency(
  blockingTaskId: string,
  blockedTaskId: string,
  _userId: string
): TaskDep {
  const blockingTask = assertFound(findDemoTask(blockingTaskId), "Task");
  const blockedTask = assertFound(findDemoTask(blockedTaskId), "Task");
  if (blockingTaskId === blockedTaskId) {
    throw new AppError("A task cannot depend on itself", 400);
  }
  if (blockingTask.project_id !== blockedTask.project_id) {
    throw new AppError("Tasks must belong to the same project", 400);
  }
  if (getDemoData().taskDependencies.some(
    (dependency) =>
      dependency.blocking_task_id === blockingTaskId &&
      dependency.blocked_task_id === blockedTaskId
  )) {
    throw new AppError("Dependency already exists", 400);
  }
  if (hasDependencyPath(blockedTaskId, blockingTaskId)) {
    throw new AppError("Dependency would create a circular loop", 400);
  }

  const dependency: TaskDep = {
    id: randomUUID(),
    blocking_task_id: blockingTaskId,
    blocked_task_id: blockedTaskId,
    created_at: new Date().toISOString(),
  };
  getDemoData().taskDependencies.push(dependency);
  return dependency;
}

// Deletes a dependency by ID.
export function deleteDemoDependency(depId: string): void {
  const data = getDemoData();
  const index = data.taskDependencies.findIndex((dependency) => dependency.id === depId);
  if (index < 0) throw new AppError("Dependency not found", 404);
  data.taskDependencies.splice(index, 1);
}

// Checks whether a dependency path already exists.
function hasDependencyPath(fromTaskId: string, targetTaskId: string): boolean {
  const visited = new Set<string>();
  const pending = [fromTaskId];

  while (pending.length > 0) {
    const current = pending.pop();
    if (!current || visited.has(current)) continue;
    if (current === targetTaskId) return true;
    visited.add(current);

    for (const dependency of getDemoData().taskDependencies) {
      if (dependency.blocking_task_id === current && dependency.blocked_task_id) {
        pending.push(dependency.blocked_task_id);
      }
    }
  }

  return false;
}

// Calculates the next task position within a section.
function nextTaskPosition(sectionId: string): number {
  return getDemoData().tasks
    .filter((task) => task.section_id === sectionId && !task.is_deleted)
    .reduce((highest, task) => Math.max(highest, task.position ?? 0), 0) + 1;
}

// Verifies optimistic concurrency timestamps.
function assertExpectedUpdatedAt(task: Task, expectedUpdatedAt: string): void {
  if (task.updated_at !== expectedUpdatedAt) {
    throw new AppError(
      "Task was modified by another user. Please refresh and try again.",
      409
    );
  }
}

// Updates task metadata after a successful mutation.
function touchTask(task: Task, userId: string): void {
  task.updated_at = new Date().toISOString();
  task.updated_by = userId;
  task.version += 1;
}

// Stores a full task snapshot for later analytics requests.
function appendTaskHistory(task: Task): void {
  getDemoData().taskHistory.push({
    id: randomUUID(),
    task_id: task.id,
    task_snapshot: { ...task },
    user_id: task.updated_by,
    event_type: "updated",
    created_at: task.updated_at,
    actor_id: task.updated_by,
  });
}

// Stores an assignee change for later workflow metrics.
function appendAssigneeEvent(
  task: Task,
  userId: string,
  eventType: "assignee_added" | "assignee_removed",
  actorId: string
): void {
  getDemoData().assigneeEvents.push({
    id: randomUUID(),
    task_id: task.id,
    project_id: task.project_id,
    user_id: userId,
    event_type: eventType,
    from_value: eventType === "assignee_removed" ? userId : null,
    to_value: eventType === "assignee_added" ? userId : null,
    created_at: task.updated_at,
    actor_id: actorId,
  });
}
