import type { HealthStatus, StatusType } from "@/types/database";
import { formatDurationOrNone, formatDurationWords } from "@/lib/duration";
import { formatFocusExplanation } from "@/lib/focus-explanation";
import {
  compareWithBaseline,
  formatComparisonContext,
  type BaselineComparison,
} from "@/lib/insight-comparison";
import { isAboutDoneTask } from "@/lib/insight-done";
import { insightEvidence, type InsightEvidence } from "@/lib/insight-evidence";
import { heldUpLine } from "@/lib/insight-held-up";
import { markIfYou } from "@/lib/insight-title";
import { HEALTH_LABELS } from "@/lib/task-format";
import {
  STATUS_LABELS,
  STATUS_ORDER,
  type ProjectOverviewRawData,
} from "./mockData";

export type InsightFilter = "all" | "waiting" | "handoff" | "focus";

/** One kind of Insight: Waiting, Handoff or Focus. */
export type InsightType = Exclude<InsightFilter, "all">;

export interface HealthDisplay {
  status: HealthStatus;
  label: string;
  summary: string;
  progressPercent: number;
  completedTasks: number;
  totalTasks: number;
  attentionCount: number;
  attentionLabel: string;
}

export interface StatusProgressRow {
  status: StatusType;
  label: string;
  count: number;
  barPercent: number;
}

export interface SectionProgressRow {
  sectionId: string;
  name: string;
  taskCount: number;
  progressPercent: number;
}

/**
 * What a card loads for itself (IC-5): a Task's timeline, shown on its face, or
 * a Member's In Progress Tasks, loaded once the evidence panel is opened.
 */
export type EvidenceSource =
  | { kind: "timeline"; taskId: string; markGaps: boolean }
  | { kind: "in-progress"; projectId: string; memberId: string };

export interface InsightCardViewModel {
  id: string;
  type: InsightType;
  typeLabel: string;
  title: string;
  explanation: string;
  /** A measure against the Project's Baseline (IC-4); null if the Insight has none. */
  comparison: BaselineComparison | null;
  /** What "See the evidence" opens (IC-5); null if the Insight predates it. */
  evidence: InsightEvidence | null;
  /** Null when the Insight names no Task or Member. */
  evidenceSource: EvidenceSource | null;
  taskId?: string;
  /** The Insight's Task is Done, so the card is marked as history (IC-11). */
  taskDone: boolean;
  /** "Holds up N Tasks" (IC-6); null when there is nothing to say. */
  heldUp: string | null;
}

export interface WorkflowSignalsViewModel {
  waitingHours: string;
  handoffCount: number;
  focusMemberCount: number;
}

export interface ProjectOverviewViewModel {
  projectId: string;
  workspaceName: string;
  projectName: string;
  description: string;
  memberCount: number;
  updatedLabel: string;
  health: HealthDisplay;
  statusRows: StatusProgressRow[];
  sections: SectionProgressRow[];
  insights: InsightCardViewModel[];
  insightTotal: number;
  workflowSignals: WorkflowSignalsViewModel;
}

function formatUpdatedLabel(lastUpdatedAt: string, now = Date.now()): string {
  const updatedAt = Date.parse(lastUpdatedAt);
  // An API without the field (mid-deploy) yields no label rather than "Invalid Date".
  if (Number.isNaN(updatedAt)) return "";
  const minutesAgo = Math.max(0, Math.floor((now - updatedAt) / 60_000));
  if (minutesAgo < 1) return "Updated just now";
  if (minutesAgo === 1) return "Updated 1 min ago";
  if (minutesAgo < 60) return `Updated ${minutesAgo} min ago`;
  const hours = Math.floor(minutesAgo / 60);
  if (hours < 24) {
    return hours === 1 ? "Updated 1 hour ago" : `Updated ${hours} hours ago`;
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return days === 1 ? "Updated yesterday" : `Updated ${days} days ago`;
  }
  const date = new Date(updatedAt).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return `Updated ${date}`;
}

function computeAttentionCount(raw: ProjectOverviewRawData): number {
  const { supportingMetrics } = raw.overview.health;
  return (
    supportingMetrics.stalledCount +
    supportingMetrics.overdueCount +
    supportingMetrics.dependencyBlockedCount
  );
}

export function formatHealthDisplay(
  raw: ProjectOverviewRawData
): HealthDisplay {
  const { health, tasks } = raw.overview;
  const progressPercent =
    tasks.total > 0 ? Math.round((tasks.completed / tasks.total) * 100) : 0;
  const attentionCount = computeAttentionCount(raw);

  return {
    status: health.status,
    label: HEALTH_LABELS[health.status],
    summary: health.summary,
    progressPercent,
    completedTasks: tasks.completed,
    totalTasks: tasks.total,
    attentionCount,
    attentionLabel: attentionCount === 1 ? "needs review" : "need review",
  };
}

export function formatStatusRows(
  raw: ProjectOverviewRawData
): StatusProgressRow[] {
  const { byStatus } = raw.overview.tasks;
  const maxCount = Math.max(...STATUS_ORDER.map((s) => byStatus[s]), 1);

  return STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_LABELS[status],
    count: byStatus[status],
    barPercent: Math.round((byStatus[status] / maxCount) * 100),
  }));
}

export function formatSectionRows(
  raw: ProjectOverviewRawData
): SectionProgressRow[] {
  return raw.sectionProgress.sections.map((section) => ({
    sectionId: section.sectionId,
    name: section.name,
    taskCount: section.taskCount,
    progressPercent: section.progressPercent,
  }));
}

function normalizeInsightType(
  insightType: string
): InsightType {
  if (insightType === "handoffs") return "handoff";
  if (insightType === "waiting" || insightType === "handoff" || insightType === "focus") {
    return insightType;
  }
  return "waiting";
}

export const INSIGHT_TYPE_LABELS: Record<InsightType, string> = {
  waiting: "Waiting",
  handoff: "Handoff",
  focus: "Focus",
};

function formatWaitingExplanation(
  metrics: Record<string, unknown>,
  narrative?: string | null
): string {
  const idleHours = Number(metrics.idleHours ?? 0);
  const currentIdle = Number(metrics.currentIdleHours ?? 0);
  const segments = Number(metrics.idleSegmentCount ?? 0);
  const totalHours = idleHours > 0 ? idleHours : currentIdle;
  const periodLabel = `idle period${segments === 1 ? "" : "s"}`;

  if (
    "idleHours" in metrics ||
    "currentIdleHours" in metrics ||
    "idleSegmentCount" in metrics
  ) {
    const explanation =
      `Spent ${formatDurationWords(totalHours)} waiting across ` +
      `${segments} ${periodLabel}.`;

    if (currentIdle > 0) {
      return `${explanation} Currently idle for ${formatDurationWords(currentIdle)}.`;
    }

    return explanation;
  }

  return narrative ?? "The workflow history contains a waiting period for this task.";
}

function formatHandoffExplanation(metrics: Record<string, unknown>): string {
  const handoffs = Number(metrics.handoffCount ?? 0);
  const maxGap = Number(metrics.maxGapHours ?? 0);
  const avgGap = Number(metrics.averageGapHours ?? 0);
  const delay = Number(metrics.statusTransitionDelayHours ?? 0);

  if (handoffs > 1 && maxGap > 0) {
    return `Handed off ${handoffs} times; the longest unassigned gap lasted ${formatDurationWords(maxGap)}.`;
  }

  if (handoffs > 0 && maxGap > 0) {
    return `Handed off ${handoffs} time${handoffs === 1 ? "" : "s"}, after an unassigned gap of ${formatDurationWords(maxGap)}.`;
  }

  if (handoffs > 0) {
    return `Recorded ${handoffs} handoff${handoffs === 1 ? "" : "s"} during the task's workflow.`;
  }

  if (avgGap > 0) {
    return `Unassigned gaps lasted ${formatDurationWords(avgGap)} on average.`;
  }

  if (delay > 0) {
    return `Recorded a status interval of about ${formatDurationWords(delay)}.`;
  }

  return "The workflow history contains a handoff for this task.";
}

function formatInsightExplanation(
  type: InsightType,
  metrics: Record<string, unknown>,
  narrative?: string | null
): string {
  if (type === "waiting") {
    return formatWaitingExplanation(metrics, narrative);
  }

  if (type === "handoff") return formatHandoffExplanation(metrics);
  return formatFocusExplanation(metrics);
}

function toEvidenceSource(
  type: InsightType,
  projectId: string,
  entityId: string | null,
  isUserInsight: boolean
): EvidenceSource | null {
  if (!entityId) return null;
  if (isUserInsight) {
    return { kind: "in-progress", projectId, memberId: entityId };
  }
  return { kind: "timeline", taskId: entityId, markGaps: type === "handoff" };
}

export function formatInsightCards(
  raw: ProjectOverviewRawData,
  currentUserId: string | null
): InsightCardViewModel[] {
  const { insights, projectMeta } = raw;

  return insights.map((insight) => {
    const type = normalizeInsightType(insight.insight_type);
    const metrics = (insight.metrics ?? {}) as Record<string, unknown>;
    const isUserInsight = insight.entity_type === "user";
    const title =
      insight.entity_label ??
      (isUserInsight
        ? (projectMeta.userLabels[insight.entity_id ?? ""] ?? "Member")
        : (projectMeta.taskLabels[insight.entity_id ?? ""] ?? "Task"));
    const comparison = compareWithBaseline(type, metrics);

    return {
      id: insight.id,
      type,
      typeLabel: INSIGHT_TYPE_LABELS[type],
      title: markIfYou(title, insight, currentUserId),
      explanation: comparison
        ? formatComparisonContext(type, metrics, comparison)
        : formatInsightExplanation(type, metrics, insight.narrative),
      comparison,
      evidence: insightEvidence(type, metrics),
      evidenceSource: toEvidenceSource(
        type,
        raw.overview.projectId,
        insight.entity_id,
        isUserInsight
      ),
      taskId: isUserInsight ? undefined : insight.entity_id ?? undefined,
      taskDone: isAboutDoneTask(insight),
      heldUp: heldUpLine(insight.tasks_held_up),
    };
  });
}

export function formatWorkflowSignals(
  raw: ProjectOverviewRawData
): WorkflowSignalsViewModel {
  const { workflowMetrics } = raw;
  return {
    waitingHours: formatDurationOrNone(workflowMetrics.totalIdleHours),
    handoffCount: workflowMetrics.handoffCount,
    focusMemberCount: workflowMetrics.focusMemberCount,
  };
}

export function buildProjectOverviewViewModel(
  raw: ProjectOverviewRawData,
  currentUserId: string | null
): ProjectOverviewViewModel {
  const insights = formatInsightCards(raw, currentUserId);

  return {
    projectId: raw.overview.projectId,
    workspaceName: raw.projectMeta.workspaceName,
    projectName: raw.projectMeta.name,
    description: raw.projectMeta.description,
    memberCount: raw.projectMeta.memberCount,
    updatedLabel: formatUpdatedLabel(raw.lastUpdatedAt),
    health: formatHealthDisplay(raw),
    statusRows: formatStatusRows(raw),
    sections: formatSectionRows(raw),
    insights,
    insightTotal: insights.length,
    workflowSignals: formatWorkflowSignals(raw),
  };
}

