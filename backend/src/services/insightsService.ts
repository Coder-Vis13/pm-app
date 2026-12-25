/**
 * insightsService
 *
 * Orchestration layer for the workflow analytics pipeline.
 *
 * Pipeline:
 *   metricsExtractorService → anomalyDetectionService → insightNarrativeService → project_insights
 *
 * This module coordinates the stages above and persists results.
 * It performs no feature engineering, ML, or narrative templating; the only
 * statistic it computes is each measure's Baseline (a median), stored with
 * the Insights.
 */

import { median } from "simple-statistics";
import { supabase } from "../lib/supabaseClient";
import { AppError } from "../lib/errors";
import {
  AnomalyDetectionResult,
  AnomalyType,
  InsightNarrativeResult,
  ProjectInsight,
  StatusType,
} from "../types/database";
import { countTasksHeldUp } from "../utils/graph";
import {
  AnomalyDetectionConfig,
  detectProjectAnomalies,
} from "./anomalyDetectionService";
import { getDependenciesForTaskIds } from "./dependencyService";
import {
  NarrativeContext,
  ProjectInsightNarratives,
  generateProjectNarratives,
} from "./insightNarrativeService";
import { extractProjectMetrics } from "./metricsExtractorService";

type InsightInsertRow = {
  project_id: string;
  insight_type: string;
  entity_type: string;
  entity_id: string;
  score: number;
  metrics: Record<string, unknown>;
  narrative: string;
  computed_at: string;
};

/** How long stored Insights are served before a read recomputes them (§5.9). */
export const INSIGHT_CACHE_MINUTES = 15;

function hasExpired(computedAt: string): boolean {
  const ageMs = Date.now() - new Date(computedAt).getTime();
  return ageMs >= INSIGHT_CACHE_MINUTES * 60 * 1000;
}

/**
 * Whether the Project has a `task_history` or `assignee_event` row newer than
 * `computedAt` (IC-7).
 *
 * `task_history` is matched on its snapshot's Project, not on the Project's
 * current Task ids, so deleted Tasks still count. `assignee_event` is checked
 * too: removing a Project Member unassigns them without editing their Tasks.
 */
async function hasTaskChangedSince(
  projectId: string,
  computedAt: string
): Promise<boolean> {
  const results = await Promise.all([
    supabase
      .from("task_history")
      .select("id")
      .eq("task_snapshot->>project_id", projectId)
      .gt("created_at", computedAt)
      .limit(1),
    supabase
      .from("assignee_event")
      .select("id")
      .eq("project_id", projectId)
      .gt("created_at", computedAt)
      .limit(1),
  ]);

  for (const { error } of results) {
    if (error) throw new AppError(error.message, 500);
  }
  return results.some(({ data }) => (data ?? []).length > 0);
}

/**
 * An Insight with its Task's title or Member's name, its Task's current Status
 * and how many Tasks that Task holds up (IC-6). The last two are null on a
 * Member Insight.
 */
type LabelledInsight = ProjectInsight & {
  entity_label: string | null;
  entity_status: StatusType | null;
  tasks_held_up: number | null;
};

function isMemberInsight(insight: ProjectInsight): boolean {
  return insight.entity_type === "user";
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/**
 * What to fix first (IC-6): Insights about Done Tasks last; otherwise the most
 * Tasks held up first, a Member Insight (which holds up none) after the Task
 * Insights with that count, then the highest score. Ties go by type and by the
 * Task's title or Member's name (IC-10). Never by row id: every compute stores
 * new rows with new ids. The Task or Member's own id only separates two with the
 * same title or name.
 */
function inListOrder(a: LabelledInsight, b: LabelledInsight): number {
  return (
    Number(a.entity_status === "done") - Number(b.entity_status === "done") ||
    (b.tasks_held_up ?? 0) - (a.tasks_held_up ?? 0) ||
    Number(isMemberInsight(a)) - Number(isMemberInsight(b)) ||
    (b.score ?? 0) - (a.score ?? 0) ||
    compareText(a.insight_type, b.insight_type) ||
    compareText(a.entity_label ?? "", b.entity_label ?? "") ||
    compareText(a.entity_id ?? "", b.entity_id ?? "")
  );
}

/** Load human-readable labels so narratives can reference task titles and user names. */
async function loadNarrativeContext(
  projectId: string
): Promise<NarrativeContext> {
  const [tasksResult, membersResult] = await Promise.all([
    supabase
      .from("task")
      .select("id, title")
      .eq("project_id", projectId)
      .eq("is_deleted", false),
    supabase
      .from("project_members")
      .select("user_id")
      .eq("project_id", projectId),
  ]);

  if (tasksResult.error) {
    throw new AppError(tasksResult.error.message, 500);
  }
  if (membersResult.error) {
    throw new AppError(membersResult.error.message, 500);
  }

  const taskTitles: Record<string, string> = {};
  for (const task of tasksResult.data ?? []) {
    if (task.id && task.title) {
      taskTitles[task.id] = task.title;
    }
  }

  const memberUserIds = (membersResult.data ?? [])
    .map((member) => member.user_id)
    .filter((userId): userId is string => Boolean(userId));

  const userNames: Record<string, string> = {};

  if (memberUserIds.length > 0) {
    const { data: users, error: usersError } = await supabase
      .from("app_user")
      .select("id, name")
      .in("id", memberUserIds);

    if (usersError) {
      throw new AppError(usersError.message, 500);
    }

    for (const user of users ?? []) {
      if (user.id && user.name) {
        userNames[user.id] = user.name;
      }
    }
  }

  return { taskTitles, userNames };
}

/** Replace all existing insights for a project to avoid stale or duplicate rows. */
async function replaceProjectInsights(
  projectId: string,
  rows: InsightInsertRow[]
): Promise<ProjectInsight[]> {
  const { error: deleteError } = await supabase
    .from("project_insights")
    .delete()
    .eq("project_id", projectId);

  if (deleteError) {
    throw new AppError(deleteError.message, 500);
  }

  if (rows.length === 0) {
    return [];
  }

  const { data, error: insertError } = await supabase
    .from("project_insights")
    .insert(rows)
    .select("*");

  if (insertError) {
    throw new AppError(insertError.message, 500);
  }

  return (data ?? []) as ProjectInsight[];
}

function flattenNarratives(
  narratives: ProjectInsightNarratives
): InsightNarrativeResult[] {
  return [
    ...narratives.waiting,
    ...narratives.handoffs,
    ...narratives.focus,
  ];
}

/**
 * Each measure's Baseline (IC-4): its median over the rows detection compared.
 * Every numeric field of a row's metrics is a measure.
 */
export function computeBaselines(
  results: Pick<AnomalyDetectionResult, "method" | "metrics">[]
): Record<string, number> {
  const valuesByMeasure = new Map<string, number[]>();

  for (const { method, metrics } of results) {
    if (method === null) continue;
    for (const [measure, value] of Object.entries(metrics)) {
      if (typeof value !== "number" || !Number.isFinite(value)) continue;
      const values = valuesByMeasure.get(measure) ?? [];
      values.push(value);
      valuesByMeasure.set(measure, values);
    }
  }

  return Object.fromEntries(
    [...valuesByMeasure].map(([measure, values]) => [measure, median(values)])
  );
}

/** Map narrated pipeline output into project_insights insert rows. */
function toInsertRows(
  projectId: string,
  insights: InsightNarrativeResult[],
  baselines: Record<AnomalyType, Record<string, number>>,
  computedAt: string
): InsightInsertRow[] {
  return insights.map((insight) => ({
    project_id: projectId,
    insight_type: insight.anomalyType,
    entity_type: insight.entityType,
    entity_id: insight.entityId,
    score: insight.score,
    metrics: {
      ...insight.metrics,
      threshold: insight.threshold,
      method: insight.method,
      sampleSize: insight.sampleSize,
      baselines: baselines[insight.anomalyType],
    },
    narrative: insight.narrative,
    computed_at: computedAt,
  }));
}

/** The last compute queued for each Project, until it settles. */
const computeQueues = new Map<string, Promise<unknown>>();

/**
 * Runs `work` once the Project's earlier queued work has settled. Two computes
 * at the same time would both delete the old Insights and then both insert
 * their own, storing every Insight twice. The queue is per process, which is
 * enough while the API runs as a single instance.
 */
function inComputeQueue<T>(projectId: string, work: () => Promise<T>): Promise<T> {
  const previous = computeQueues.get(projectId) ?? Promise.resolve();
  const current = previous.then(work, work);
  computeQueues.set(projectId, current);

  const forget = () => {
    if (computeQueues.get(projectId) === current) computeQueues.delete(projectId);
  };
  current.then(forget, forget);
  return current;
}

/** Compute a fresh snapshot of a Project's Insights, after any already running. */
export function computeProjectInsights(
  projectId: string,
  userId: string,
  detectionConfig?: AnomalyDetectionConfig
): Promise<ProjectInsight[]> {
  return inComputeQueue(projectId, () =>
    runInsightPipeline(projectId, userId, detectionConfig)
  );
}

/**
 * Run the full analytics pipeline for a project and persist flagged insights.
 * Call it only from the Project's compute queue.
 *
 * 1. Extract feature vectors
 * 2. Detect anomalies
 * 3. Generate deterministic narratives
 * 4. Replace prior project_insights rows with the new snapshot
 */
async function runInsightPipeline(
  projectId: string,
  userId: string,
  detectionConfig?: AnomalyDetectionConfig
): Promise<ProjectInsight[]> {
  const computedAt = new Date().toISOString();

  const [metrics, narrativeContext] = await Promise.all([
    extractProjectMetrics(projectId, userId, computedAt),
    loadNarrativeContext(projectId),
  ]);

  const anomalies = detectProjectAnomalies(metrics, detectionConfig);
  const narratives = generateProjectNarratives(anomalies, narrativeContext);
  const flaggedInsights = flattenNarratives(narratives);
  const baselines = {
    waiting: computeBaselines(anomalies.waiting),
    handoff: computeBaselines(anomalies.handoffs),
    focus: computeBaselines(anomalies.focus),
  };
  const rows = toInsertRows(projectId, flaggedInsights, baselines, computedAt);

  const result = await replaceProjectInsights(projectId, rows);

  return toListedInsights(projectId, result);
}

// Adds task and member labels, and each Task's current Status (IC-11) and count
// of Tasks held up (IC-6), to persisted insight rows and puts them in list order.
// These are read afresh each time: adding a Dependency isn't in Task History, so
// it doesn't recompute the Insights.
async function toListedInsights(
  projectId: string,
  insights: ProjectInsight[]
): Promise<ProjectInsight[]> {
  const hasTaskInsights = insights.some(
    (insight) => !isMemberInsight(insight)
  );
  const userIds = insights
    .filter(isMemberInsight)
    .map((insight) => insight.entity_id)
    .filter((id): id is string => Boolean(id));

  const [tasksResult, usersResult] = await Promise.all([
    // Every Task, not only the flagged ones: any may be a Dependent Task.
    hasTaskInsights
      ? supabase
          .from("task")
          .select("id, title, status, is_deleted")
          .eq("project_id", projectId)
      : Promise.resolve({ data: [], error: null }),
    userIds.length > 0
      ? supabase
          .from("app_user")
          .select("id, name")
          .in("id", userIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (tasksResult.error) {
    throw new AppError(tasksResult.error.message, 500);
  }
  if (usersResult.error) {
    throw new AppError(usersResult.error.message, 500);
  }

  const tasks = tasksResult.data ?? [];
  const activeTasks = tasks.filter((task) => !task.is_deleted);
  const dependencies = await getDependenciesForTaskIds(
    activeTasks.map((task) => task.id)
  );
  const tasksById = new Map(tasks.map((task) => [task.id, task]));
  const userLabels = new Map(
    (usersResult.data ?? []).map((user) => [user.id, user.name])
  );

  const labelled = insights.map((insight): LabelledInsight => {
    const id = insight.entity_id ?? "";
    if (isMemberInsight(insight)) {
      return {
        ...insight,
        entity_label: userLabels.get(id) ?? null,
        entity_status: null,
        tasks_held_up: null,
      };
    }
    const task = tasksById.get(id);
    return {
      ...insight,
      entity_label: task?.title ?? null,
      entity_status: (task?.status ?? null) as StatusType | null,
      tasks_held_up: countTasksHeldUp(id, dependencies, activeTasks),
    };
  });

  return labelled.sort(inListOrder);
}

/** A Project's stored Insights, or null when they need computing (§5.9, IC-7). */
async function loadCurrentInsights(
  projectId: string
): Promise<ProjectInsight[] | null> {
  const { data, error } = await supabase
    .from("project_insights")
    .select("*")
    .eq("project_id", projectId)
    .order("computed_at", { ascending: false });

  if (error) {
    throw new AppError(error.message, 500);
  }

  const rows = (data ?? []) as ProjectInsight[];
  if (
    rows.length === 0 ||
    hasExpired(rows[0].computed_at) ||
    (await hasTaskChangedSince(projectId, rows[0].computed_at))
  ) {
    return null;
  }
  return rows;
}

/**
 * Read a Project's Insights, in list order. When none are stored, the newest is
 * INSIGHT_CACHE_MINUTES or more old, or a Task has changed since they were
 * computed, this runs the Insight pipeline and stores its result in place of
 * the old Insights before returning it (§5.9, IC-7).
 *
 * Once it is this read's turn it checks again, so reads that waited for the
 * same compute return what it stored.
 */
export async function getProjectInsights(
  projectId: string,
  userId: string
): Promise<ProjectInsight[]> {
  const current = await loadCurrentInsights(projectId);
  if (current) return toListedInsights(projectId, current);

  return inComputeQueue(projectId, async () => {
    const stored = await loadCurrentInsights(projectId);
    return stored
      ? toListedInsights(projectId, stored)
      : runInsightPipeline(projectId, userId);
  });
}
