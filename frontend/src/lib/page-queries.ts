import { queryOptions } from "@tanstack/react-query";

import { getSectionTasks, getSectionTaskSummary, getTaskDetailBundle } from "@/api/task";
import { fetchProjectOverviewCore } from "@/data/project-overview/mockData";
import { queryKeys } from "@/lib/query-keys";
import type { StatusType } from "@/types/database";

// The queries a screen opens with, shared by the screen and by the early load on
// hover so both use the same cache entry.

/** What a Project's screen waits for. Its Insights load separately. */
export const projectOverviewCoreQuery = (projectId: string) =>
  queryOptions({
    queryKey: queryKeys.projectOverviewCore(projectId),
    queryFn: () => fetchProjectOverviewCore(projectId),
  });

export const sectionSummaryQuery = (projectId: string, sectionId: string) =>
  queryOptions({
    queryKey: queryKeys.sectionSummary(projectId, sectionId),
    queryFn: () => getSectionTaskSummary(projectId, sectionId),
  });

export type SectionTaskTab = "all" | StatusType;

/** A Section's Task list on one Status tab; it opens on "all". */
export const sectionTasksQuery = (
  projectId: string,
  sectionId: string,
  tab: SectionTaskTab = "all"
) =>
  queryOptions({
    queryKey: queryKeys.sectionTasks(projectId, sectionId, tab),
    queryFn: () =>
      getSectionTasks(projectId, sectionId, tab === "all" ? undefined : tab),
  });

export const taskDetailQuery = (taskId: string) =>
  queryOptions({
    queryKey: queryKeys.taskDetailBundle(taskId),
    queryFn: () => getTaskDetailBundle(taskId),
  });
