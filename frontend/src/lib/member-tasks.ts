/** The Tasks a Member is one of the Assignees on. */
export function assignedTo<T>(
  memberId: string,
  tasks: { task: T; assignees: { user_id: string | null }[] }[]
): T[] {
  return tasks
    .filter(({ assignees }) =>
      assignees.some((assignee) => assignee.user_id === memberId)
    )
    .map(({ task }) => task);
}
