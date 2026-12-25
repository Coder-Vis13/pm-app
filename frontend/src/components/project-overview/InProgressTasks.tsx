import { useQueries, useQuery } from "@tanstack/react-query";
import { getTaskAssignees, getTasks } from "@/api/task";
import { ToneDot } from "@/components/task/ToneBadges";
import { assignedTo } from "@/lib/member-tasks";
import { queryKeys } from "@/lib/query-keys";
import { statusTone } from "@/lib/tones";
import { usePrefetch } from "@/lib/use-prefetch";
import { EvidenceLoadNotice } from "./EvidenceLoadNotice";

/**
 * A Focus Insight's In Progress Tasks in this Project, each opening that Task
 * (IC-5). Mounted only while the panel is open.
 */
export function InProgressTasks({
  projectId,
  memberId,
  onTaskSelect,
}: {
  projectId: string;
  memberId: string;
  onTaskSelect?: (taskId: string) => void;
}) {
  const prefetch = usePrefetch();
  const projectTasks = useQuery({
    queryKey: queryKeys.projectTasks(projectId),
    queryFn: () => getTasks(projectId),
  });
  const inProgress = (projectTasks.data ?? []).filter(
    (task) => task.status === "in_progress"
  );
  // The Project's Task list carries no Assignees, so each Task's are fetched.
  const withAssignees = useQueries({
    queries: inProgress.map((task) => ({
      queryKey: queryKeys.taskAssignees(task.id),
      queryFn: () => getTaskAssignees(task.id),
      // Pairs the Task with its Assignees; the cache still holds only the latter.
      select: (assignees: Awaited<ReturnType<typeof getTaskAssignees>>) => ({
        task,
        assignees,
      }),
    })),
  });

  const failed =
    projectTasks.isError || withAssignees.some((query) => query.isError);
  if (
    failed ||
    projectTasks.isPending ||
    withAssignees.some((query) => query.isPending)
  ) {
    return <EvidenceLoadNotice subject="In Progress Tasks" failed={failed} />;
  }

  const tasks = assignedTo(
    memberId,
    withAssignees.flatMap((query) => query.data ?? [])
  );

  return (
    <div role="group" aria-label="In Progress Tasks">
      <p className="mb-1.5 font-medium text-neutral-900">In Progress Tasks</p>
      {tasks.length === 0 ? (
        <p className="text-neutral-500">No Tasks In Progress right now.</p>
      ) : (
        <ul className="space-y-1">
          {tasks.map((task) => (
            <li key={task.id} className="flex items-center gap-1.5">
              <ToneDot tone={statusTone(task.status)} />
              <button
                type="button"
                onClick={() => onTaskSelect?.(task.id)}
                {...prefetch({ type: "task", taskId: task.id })}
                className="cursor-pointer rounded-sm text-left text-neutral-700 underline-offset-4 outline-none hover:text-neutral-900 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {task.title}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
