/**
 * insightsService
 *
 * Orchestration layer for the workflow analytics pipeline.
 *
 * Pipeline:
 *   metricsExtractorService → anomalyDetectionService → insightNarrativeService → project_insights
 *
 * This module coordinates the stages above and persists results.
 * It performs no feature engineering, ML, statistics, or narrative templating.
 */

import { supabase } from "../lib/supabaseClient";
import { AppError } from "../lib/errors";
import { InsightNarrativeResult, ProjectInsight } from "../types/database";
import {
  AnomalyDetectionConfig,
  detectProjectAnomalies,
} from "./anomalyDetectionService";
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
 * Whether a Task in the Project has an entry in Task History, or an Assignee
 * added or removed, after `computedAt` (IC-7).
 *
 * Task History is matched on its snapshot's Project, not on the Project's
 * current Task ids, so deleted Tasks still count. Assignee events are checked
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

  return results.some(({ data, error }) => {
    if (error) throw new AppError(error.message, 500);
    return (data ?? []).length > 0;
  });
}

/**
 * Newest first, then by id: rows from one compute share `computed_at`, so the
 * id keeps the order deterministic. Matches `getProjectInsights`' query order
 * (Postgres compares uuids bytewise, as `<` does lowercase hex strings).
 */
function byNewestThenId(a: ProjectInsight, b: ProjectInsight): number {
  const byTime = Date.parse(b.computed_at) - Date.parse(a.computed_at);
  if (byTime !== 0) return byTime;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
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

  return ((data ?? []) as ProjectInsight[]).sort(byNewestThenId);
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

/** Map narrated pipeline output into project_insights insert rows. */
function toInsertRows(
  projectId: string,
  insights: InsightNarrativeResult[],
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
    },
    narrative: insight.narrative,
    computed_at: computedAt,
  }));
}

/**
 * Run the full analytics pipeline for a project and persist flagged insights.
 *
 * 1. Extract feature vectors
 * 2. Detect anomalies
 * 3. Generate deterministic narratives
 * 4. Replace prior project_insights rows with the new snapshot
 */
export async function computeProjectInsights(
  projectId: string,
  userId: string,
  detectionConfig?: AnomalyDetectionConfig
): Promise<ProjectInsight[]> {
  const computedAt = new Date().toISOString();

  const [metrics, narrativeContext] = await Promise.all([
    extractProjectMetrics(projectId, userId),
    loadNarrativeContext(projectId),
  ]);

  const anomalies = detectProjectAnomalies(metrics, detectionConfig);
  const narratives = generateProjectNarratives(anomalies, narrativeContext);
  const flaggedInsights = flattenNarratives(narratives);
  const rows = toInsertRows(projectId, flaggedInsights, computedAt);

  const result = await replaceProjectInsights(projectId, rows);

  return addProjectInsightLabels(projectId, result);
}

// Adds task and member labels to persisted insight rows for display.
async function addProjectInsightLabels(
  projectId: string,
  insights: ProjectInsight[]
): Promise<ProjectInsight[]> {
  const taskIds = insights
    .filter((insight) => insight.entity_type !== "user")
    .map((insight) => insight.entity_id)
    .filter((id): id is string => Boolean(id));
  const userIds = insights
    .filter((insight) => insight.entity_type === "user")
    .map((insight) => insight.entity_id)
    .filter((id): id is string => Boolean(id));

  const [tasksResult, usersResult] = await Promise.all([
    taskIds.length > 0
      ? supabase
          .from("task")
          .select("id, title")
          .eq("project_id", projectId)
          .in("id", taskIds)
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

  const taskLabels = new Map(
    (tasksResult.data ?? []).map((task) => [task.id, task.title])
  );
  const userLabels = new Map(
    (usersResult.data ?? []).map((user) => [user.id, user.name])
  );

  return insights.map((insight) => ({
    ...insight,
    entity_label:
      insight.entity_type === "user"
        ? userLabels.get(insight.entity_id ?? "") ?? null
        : taskLabels.get(insight.entity_id ?? "") ?? null,
  }));
}


/**
 * Read a Project's Insights, newest first. When none are stored, the newest is
 * INSIGHT_CACHE_MINUTES or more old, or a Task has changed since they were
 * computed, this runs the Insight pipeline and stores its result in place of
 * the old Insights before returning it (§5.9, IC-7).
 */
export async function getProjectInsights(
  projectId: string,
  userId: string
): Promise<ProjectInsight[]> {
  const { data, error } = await supabase
    .from("project_insights")
    .select("*")
    .eq("project_id", projectId)
    .order("computed_at", { ascending: false })
    .order("id", { ascending: true });

  if (error) {
    throw new AppError(error.message, 500);
  }

  const rows = (data ?? []) as ProjectInsight[];
  if (
    rows.length === 0 ||
    hasExpired(rows[0].computed_at) ||
    (await hasTaskChangedSince(projectId, rows[0].computed_at))
  ) {
    return computeProjectInsights(projectId, userId);
  }

  return addProjectInsightLabels(projectId, rows);
}
