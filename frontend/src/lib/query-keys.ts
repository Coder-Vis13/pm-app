// Shared React Query keys — same key means the same cached API data.

export const queryKeys = {
  workspaces: () => ["workspaces"] as const,

  project: (projectId: string) => ["project", projectId] as const,

  projects: (workspaceId: string) => ["projects", workspaceId] as const,

  sections: (projectId: string) => ["sections", projectId] as const,

  projectMembers: (projectId: string) =>
    ["project-members", projectId] as const,

  workspaceMembers: (workspaceId: string) =>
    ["workspace-members", workspaceId] as const,

  workspaceInvitations: (workspaceId: string) =>
    ["workspace-invitations", workspaceId] as const,

  sidebarTree: () => ["sidebar-tree"] as const,

  myTasks: () => ["my-tasks"] as const,

  projectOverview: (projectId: string) =>
    ["project-overview", projectId] as const,

  homeProjectOverviews: (projectIds: string[]) =>
    ["home-project-overviews", [...projectIds].sort().join(",")] as const,

  projectOverviewCore: (projectId: string) =>
    ["project-overview-core", projectId] as const,

  projectOverviewInsights: (projectId: string) =>
    ["project-overview-insights", projectId] as const,

  projectOverviewWorkflowTotals: (projectId: string) =>
    ["project-overview-workflow-totals", projectId] as const,

  sectionSummary: (projectId: string, sectionId: string) =>
    ["section-summary", projectId, sectionId] as const,

  sectionTasks: (
    projectId: string,
    sectionId: string,
    tab: string
  ) => ["section-tasks", projectId, sectionId, tab] as const,

  // Prefix matching a Section's list on every Status tab.
  sectionTasksAllTabs: (projectId: string, sectionId: string) =>
    ["section-tasks", projectId, sectionId] as const,

  taskDetailBundle: (taskId: string) => ["task-detail", taskId] as const,

  task: (taskId: string) => ["task", taskId] as const,

  taskSubtasks: (taskId: string) => ["task-subtasks", taskId] as const,

  taskDependencyDetails: (taskId: string) =>
    ["task-dependency-details", taskId] as const,

  taskAssignees: (taskId: string) => ["task-assignees", taskId] as const,

  taskImpact: (taskId: string) => ["task-impact", taskId] as const,

  projectTasks: (projectId: string) => ["project-tasks", projectId] as const,

  taskStatusSegments: (taskId: string) =>
    ["task-status-segments", taskId] as const,

  taskAssigneeEvents: (taskId: string) =>
    ["task-assignee-events", taskId] as const,

  // Prefixes matching every Project's or Section list's entry.
  allProjectLookups: () => ["project"] as const,

  allProjects: () => ["projects"] as const,

  allSections: () => ["sections"] as const,

  // Prefixes matching every Task's entry, for changes that span many Tasks.
  allTaskAssignees: () => ["task-assignees"] as const,

  allTaskSubtasks: () => ["task-subtasks"] as const,

  allTaskAssigneeEvents: () => ["task-assignee-events"] as const,
};
