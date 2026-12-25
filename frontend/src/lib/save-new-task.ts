import type { QueryClient, QueryKey } from "@tanstack/react-query";

import type { TaskDetailBundle } from "@/api/task";
import { invalidateAfterTaskChange } from "@/lib/invalidate-after-task-change";
import { queryKeys } from "@/lib/query-keys";
import type {
  SectionTask,
  SectionTaskSummary,
  Task,
  TaskAssignee,
} from "@/types/database";

interface NewTaskPlace {
  projectId: string;
  sectionId: string;
  /** Set when the new Task is a Subtask. */
  parentTaskId?: string;
}

/** What a create endpoint replies with, plus any Assignee added after it. */
type SavedTask = Task & { assignees?: TaskAssignee[] };

/** A cached query that shows the new Task, and how to add the Task to it. */
interface CachedView {
  queryKey: QueryKey;
  add: (data: unknown, row: SectionTask, query: ViewQuery) => unknown;
}

interface ViewQuery {
  queryKey: QueryKey;
  /**
   * The data was fetched while the Task was being saved, so it may or may not
   * include the Task. A list can tell by looking for the row. A count can't, so
   * it stays as fetched: one too few until the refresh, but never one too many.
   */
  fetchedDuringSave: boolean;
}

/**
 * Runs `save`, then shows the Task it returns in every cached list and count it
 * belongs to, so the Task is on screen before the background refresh lands. If
 * `save` fails, nothing is added and the error is passed on.
 */
export async function saveNewTask<T extends SavedTask>(
  queryClient: QueryClient,
  place: NewTaskPlace,
  save: () => Promise<T>
): Promise<T> {
  const views = cachedViews(place);

  // A refetch that lands during the save may or may not include the new Task,
  // so stop any that are running. One can still start and finish during it.
  await cancelRefetches(queryClient, views);
  const fetchesBefore = countFetches(queryClient, views);

  try {
    const task = await save();

    // A refetch still running now could land later and drop the new row.
    await cancelRefetches(queryClient, views);
    showSavedTask(
      queryClient,
      views,
      fetchesBefore,
      toRow(task, assigneesOf(queryClient, place, task))
    );

    return task;
  } finally {
    // Also after a failure: the server can fail after it has saved the Task.
    refresh(queryClient, place);
  }
}

/**
 * Every cached query the new Task shows in. Refetches are cancelled, and the
 * Task is added, for exactly these.
 */
function cachedViews({
  projectId,
  sectionId,
  parentTaskId,
}: NewTaskPlace): CachedView[] {
  const summary = view<SectionTaskSummary>(
    queryKeys.sectionSummary(projectId, sectionId),
    (counts, row, { fetchedDuringSave }) =>
      fetchedDuringSave ? counts : withTaskCounted(counts, row)
  );
  const allTabs = queryKeys.sectionTasksAllTabs(projectId, sectionId);

  if (!parentTaskId) {
    return [
      summary,
      view<SectionTask[]>(allTabs, (tasks, row, { queryKey }) =>
        ["all", row.status].includes(String(queryKey.at(-1)))
          ? withRow(tasks, row)
          : tasks
      ),
    ];
  }

  return [
    summary,
    view<SectionTask[]>(allTabs, (tasks, _row, { fetchedDuringSave }) =>
      fetchedDuringSave
        ? tasks
        : tasks.map((parent) =>
            parent.id === parentTaskId
              ? { ...parent, subtaskCount: parent.subtaskCount + 1 }
              : parent
          )
    ),
    view<SectionTask[]>(
      queryKeys.taskSubtasks(parentTaskId),
      (subtasks, row) => withRow(subtasks, row)
    ),
    view<TaskDetailBundle>(
      queryKeys.taskDetailBundle(parentTaskId),
      (bundle, row) => ({
        ...bundle,
        subtasks: withRow(bundle.subtasks, row),
      })
    ),
  ];
}

/** Declares the type of the data cached under `queryKey`. */
function view<Data>(
  queryKey: QueryKey,
  add: (data: Data, row: SectionTask, query: ViewQuery) => Data
): CachedView {
  return {
    queryKey,
    add: (data, row, query) => add(data as Data, row, query),
  };
}

async function cancelRefetches(queryClient: QueryClient, views: CachedView[]) {
  await Promise.all(
    views.map(({ queryKey }) => queryClient.cancelQueries({ queryKey }))
  );
}

/** How many times each view's data has been set, by query hash. */
function countFetches(queryClient: QueryClient, views: CachedView[]) {
  return new Map(
    views
      .flatMap(({ queryKey }) => queryClient.getQueryCache().findAll({ queryKey }))
      .map((query) => [query.queryHash, query.state.dataUpdateCount])
  );
}

function refresh(
  queryClient: QueryClient,
  { projectId, sectionId, parentTaskId }: NewTaskPlace
) {
  invalidateAfterTaskChange(queryClient, { projectId, sectionId });

  if (parentTaskId) {
    // The parent's dialog is closed while a Subtask is created, so force the
    // refetch: it should be fresh by the time the parent is opened again.
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskDetailBundle(parentTaskId),
      refetchType: "all",
    });
  }
}

function showSavedTask(
  queryClient: QueryClient,
  views: CachedView[],
  fetchesBefore: Map<string, number>,
  row: SectionTask
) {
  for (const { queryKey, add } of views) {
    for (const query of queryClient.getQueryCache().findAll({ queryKey })) {
      const fetchedDuringSave =
        query.state.dataUpdateCount !== fetchesBefore.get(query.queryHash);

      // Data that hasn't loaded yet is left to load in full.
      queryClient.setQueryData<unknown>(
        query.queryKey,
        (data: unknown) =>
          data &&
          add(data, row, { queryKey: query.queryKey, fetchedDuringSave })
      );
    }
  }
}

/** A new Task has no Dependencies or Subtasks yet. */
function toRow(task: Task, assignees: TaskAssignee[]): SectionTask {
  return { ...task, assignees, dependencyCount: 0, subtaskCount: 0 };
}

/**
 * The server gives a new Subtask its parent's first Assignee, but its reply
 * doesn't say so. Read it from the parent, so the Subtask doesn't show as
 * unassigned until the refresh.
 */
function assigneesOf(
  queryClient: QueryClient,
  { projectId, sectionId, parentTaskId }: NewTaskPlace,
  task: SavedTask
): TaskAssignee[] {
  if (!parentTaskId) return task.assignees ?? [];

  const parentAssignees =
    queryClient.getQueryData<TaskDetailBundle>(
      queryKeys.taskDetailBundle(parentTaskId)
    )?.assignees ??
    queryClient
      .getQueriesData<SectionTask[]>({
        queryKey: queryKeys.sectionTasksAllTabs(projectId, sectionId),
      })
      .flatMap(([, tasks]) => tasks ?? [])
      .find((other) => other.id === parentTaskId)?.assignees ??
    [];

  return parentAssignees.slice(0, 1).map((assignee) => ({
    ...assignee,
    id: `${task.id}:${assignee.user_id}`,
    task_id: task.id,
  }));
}

/** Adds the row, unless it is already there, where the server sorts it: by position, with nulls last. */
function withRow(rows: SectionTask[], row: SectionTask): SectionTask[] {
  if (rows.some((other) => other.id === row.id)) return rows;

  const sortPosition = (task: Task) => task.position ?? Infinity;
  const next = rows.findIndex(
    (other) => sortPosition(other) > sortPosition(row)
  );

  return next === -1 ? [...rows, row] : rows.toSpliced(next, 0, row);
}

function withTaskCounted(
  summary: SectionTaskSummary,
  { status }: Task
): SectionTaskSummary {
  const total = summary.total + 1;
  const completed = summary.completed + (status === "done" ? 1 : 0);

  return {
    ...summary,
    total,
    completed,
    remaining: total - completed,
    byStatus: { ...summary.byStatus, [status]: summary.byStatus[status] + 1 },
    progressPercent: Math.round((completed / total) * 100),
  };
}
