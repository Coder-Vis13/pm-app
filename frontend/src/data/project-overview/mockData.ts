import {
  getProjectMetrics,
  getProjectOverviewCore,
} from "@/api/metrics";
import { getProjectInsights } from "@/api/insights";
import type {
  ProjectInsight,
  ProjectOverview,
  ProjectSectionProgress,
  StatusType,
} from "@/types/database";

export interface ProjectOverviewCoreData {
  overview: ProjectOverview;
  sectionProgress: ProjectSectionProgress;
  lastUpdatedAt: string;
}

/** The Workflow Signals totals that don't come from the Insights. */
export interface WorkflowTotals {
  totalIdleHours: number;
  handoffCount: number;
}

/** Raw bundle from backend API responses. */
export interface ProjectOverviewRawData
  extends ProjectOverviewCoreData {
  insights: ProjectInsight[];
  workflowMetrics: WorkflowTotals & { focusMemberCount: number };
  projectMeta: {
    workspaceName: string;
    name: string;
    description: string;
    memberCount: number;
    taskLabels: Record<string, string>;
    userLabels: Record<string, string>;
  };
}

export function countFocusInsights(insights: ProjectInsight[]): number {
  return insights.filter((insight) => {
    const type = insight.insight_type;
    return type === "focus" || type === "focus_overload";
  }).length;
}

// Load the data needed for the main project overview.
export async function fetchProjectOverviewCore(
  projectId: string
): Promise<ProjectOverviewCoreData> {
  return getProjectOverviewCore(projectId);
}

// Load the Project's Insights.
export async function fetchProjectOverviewInsights(
  projectId: string
): Promise<ProjectInsight[]> {
  return (await getProjectInsights(projectId)) ?? [];
}

// Load the Workflow Signals totals that don't come from the Insights.
export async function fetchProjectOverviewWorkflowTotals(
  projectId: string
): Promise<WorkflowTotals> {
  const metrics = await getProjectMetrics(projectId);

  return {
    totalIdleHours: metrics.totalIdleHours ?? 0,
    handoffCount: metrics.assigneeHandoffs?.length ?? 0,
  };
}

export const STATUS_LABELS: Record<StatusType, string> = {
  to_do: "To do",
  in_progress: "In progress",
  waiting: "Waiting",
  blocked: "Blocked",
  done: "Done",
};

export const STATUS_ORDER: StatusType[] = [
  "to_do",
  "in_progress",
  "waiting",
  "blocked",
  "done",
];
