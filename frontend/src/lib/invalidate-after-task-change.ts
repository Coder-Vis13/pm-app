import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

export interface InvalidateAfterTaskChangeOptions {
  projectId?: string;
  /** With `projectId`, also refreshes this Section's counts. */
  sectionId?: string;
  taskId?: string;
}

/** Broad cache refresh after a task is created, updated, or deleted. */
export function invalidateAfterTaskChange(
  queryClient: QueryClient,
  options: InvalidateAfterTaskChangeOptions = {}
): void {
  const { projectId, sectionId, taskId } = options;

  void queryClient.invalidateQueries({ queryKey: queryKeys.myTasks() });
  void queryClient.invalidateQueries({ queryKey: ["section-tasks"] });
  void queryClient.invalidateQueries({ queryKey: queryKeys.allTaskSubtasks() });

  void queryClient.invalidateQueries({ queryKey: ["home-project-overviews"] });

  if (projectId) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.projectOverview(projectId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.projectOverviewCore(projectId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.projectOverviewInsights(projectId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.projectOverviewWorkflowTotals(projectId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.projectTasks(projectId),
    });
  }

  if (projectId && sectionId) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.sectionSummary(projectId, sectionId),
    });
  }

  if (taskId) {
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskDetailBundle(taskId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskImpact(taskId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskStatusSegments(taskId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskAssigneeEvents(taskId),
    });
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskAssignees(taskId),
    });
  }
}
