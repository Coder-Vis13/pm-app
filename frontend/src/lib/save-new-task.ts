import type { QueryClient } from "@tanstack/react-query";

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
  // A refetch that lands during the save may or may not include the new Task,
  // so its counts couldn't be trusted. The refresh below replaces it.
  await cancelRefetches(queryClient, place);

  try {
    const task = await save();

    // A refetch still running now could land later and drop the new row.
    await cancelRefetches(queryClient, place);
    showSavedTask(queryClient, place, task);

    return task;
  } finally {
    // Also after a failure: the server can fail after it has saved the Task.
    refresh(queryClient, place);
  }
}

/** The cached queries that `showSavedTask` changes. */
function changedKeys({ projectId, sectionId, parentTaskId }: NewTaskPlace) {
  return [
    queryKeys.sectionSummary(projectId, sectionId),
    queryKeys.sectionTasksAllTabs(projectId, sectionId),
    ...(parentTaskId
      ? [
          queryKeys.taskDetailBundle(parentTaskId),
          queryKeys.taskSubtasks(parentTaskId),
        ]
      : []),
  ];
}

async function cancelRefetches(queryClient: QueryClient, place: NewTaskPlace) {
  await Promise.all(
    changedKeys(place).map((queryKey) => queryClient.cancelQueries({ queryKey }))
  );
}

function refresh(queryClient: QueryClient, place: NewTaskPlace) {
  invalidateAfterTaskChange(queryClient, { projectId: place.projectId });

  void queryClient.invalidateQueries({
    queryKey: queryKeys.sectionSummary(place.projectId, place.sectionId),
  });

  if (place.parentTaskId) {
    // The parent's dialog is closed while a Subtask is created, so force the
    // refetch: it should be fresh by the time the parent is opened again.
    void queryClient.invalidateQueries({
      queryKey: queryKeys.taskDetailBundle(place.parentTaskId),
      refetchType: "all",
    });
  }
}

function showSavedTask(
  queryClient: QueryClient,
  { projectId, sectionId, parentTaskId }: NewTaskPlace,
  task: SavedTask
) {
  queryClient.setQueryData<SectionTaskSummary>(
    queryKeys.sectionSummary(projectId, sectionId),
    (summary) => summary && withTaskCounted(summary, task)
  );

  if (!parentTaskId) {
    const row = toRow(task, task.assignees ?? []);

    for (const tab of ["all", task.status]) {
      queryClient.setQueryData<SectionTask[]>(
        queryKeys.sectionTasks(projectId, sectionId, tab),
        (tasks) => tasks && withRow(tasks, row)
      );
    }
    return;
  }

  const row = toRow(
    task,
    inheritedAssignees(queryClient, { projectId, sectionId, parentTaskId }, task)
  );

  queryClient.setQueriesData<SectionTask[]>(
    { queryKey: queryKeys.sectionTasksAllTabs(projectId, sectionId) },
    (tasks) =>
      tasks?.map((parent) =>
        parent.id === parentTaskId
          ? { ...parent, subtaskCount: parent.subtaskCount + 1 }
          : parent
      )
  );
  queryClient.setQueryData<SectionTask[]>(
    queryKeys.taskSubtasks(parentTaskId),
    (subtasks) => subtasks && withRow(subtasks, row)
  );
  queryClient.setQueryData<TaskDetailBundle>(
    queryKeys.taskDetailBundle(parentTaskId),
    (bundle) => bundle && { ...bundle, subtasks: withRow(bundle.subtasks, row) }
  );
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
function inheritedAssignees(
  queryClient: QueryClient,
  { projectId, sectionId, parentTaskId }: Required<NewTaskPlace>,
  subtask: Task
): TaskAssignee[] {
  const parentAssignees =
    queryClient.getQueryData<TaskDetailBundle>(
      queryKeys.taskDetailBundle(parentTaskId)
    )?.assignees ??
    queryClient
      .getQueriesData<SectionTask[]>({
        queryKey: queryKeys.sectionTasksAllTabs(projectId, sectionId),
      })
      .flatMap(([, tasks]) => tasks ?? [])
      .find((task) => task.id === parentTaskId)?.assignees ??
    [];

  return parentAssignees.slice(0, 1).map((assignee) => ({
    ...assignee,
    id: `${subtask.id}:${assignee.user_id}`,
    task_id: subtask.id,
  }));
}

/** Adds the row, unless it is already there, where the server sorts it: by position, with nulls last. */
function withRow(rows: SectionTask[], row: SectionTask): SectionTask[] {
  if (rows.some((other) => other.id === row.id)) return rows;

  const place = (task: Task) => task.position ?? Infinity;
  const next = rows.findIndex((other) => place(other) > place(row));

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
