/**
 * The Tasks a Member is one of the Assignees on. `assigneesByTask[i]` holds the
 * Assignees of `tasks[i]`.
 */
export function assignedTo<T>(
  memberId: string,
  tasks: T[],
  assigneesByTask: { user_id: string | null }[][]
): T[] {
  return tasks.filter((_, index) =>
    assigneesByTask[index]?.some((assignee) => assignee.user_id === memberId)
  );
}
