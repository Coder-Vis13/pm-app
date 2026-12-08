import { Task, TaskDep } from "../types/database";


// Tasks waiting on this task to finish
export function getBlockedTasks(
  taskId: string,
  deps: TaskDep[]
): string[] {
  return deps
    .filter((d) => d.blocking_task_id === taskId && d.blocked_task_id)
    .map((d) => d.blocked_task_id as string);
}


// All tasks transitively waiting on this task
//bfs using queue
export function getTransitiveDependents(
  taskId: string,
  deps: TaskDep[]
): Set<string> {
  const result = new Set<string>();
  const queue = getBlockedTasks(taskId, deps);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (result.has(current)) continue;
    result.add(current);
    queue.push(...getBlockedTasks(current, deps));
  }

  return result;
}


/**
 * How many Tasks `taskId` holds up (IC-6): its Dependent Tasks, direct or
 * indirect, that aren't Done, each counted once. A Done Task holds up none. A
 * Done Task partway down a chain isn't counted, but the Tasks beyond it still
 * are. Callers pass only the Project's non-deleted Tasks, and the Dependencies
 * between them.
 */
export function countTasksHeldUp(
  taskId: string,
  deps: TaskDep[],
  tasks: Pick<Task, "id" | "status">[]
): number {
  if (tasks.some((task) => task.id === taskId && task.status === "done")) {
    return 0;
  }
  const unfinished = new Set(
    tasks.filter((task) => task.status !== "done").map((task) => task.id)
  );
  return [...getTransitiveDependents(taskId, deps)].filter((id) =>
    unfinished.has(id)
  ).length;
}
