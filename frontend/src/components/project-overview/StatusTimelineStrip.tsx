import { useQuery } from "@tanstack/react-query";
import { getTaskAssigneeEvents, getTaskStatusSegments } from "@/api/history";
import { ToneDot } from "@/components/task/ToneBadges";
import { formatDate } from "@/components/task-detail-dialog/task-detail-dialog-utils";
import { queryKeys } from "@/lib/query-keys";
import { buildStatusStrip, type StatusStrip } from "@/lib/status-strip";
import { statusTone } from "@/lib/tones";
import { cn } from "@/lib/utils";

function Strip({ strip }: { strip: StatusStrip }) {
  return (
    <>
      {/* The strip only draws what the lists below say, so screen readers skip it. */}
      <div aria-hidden="true">
        <div className="flex h-2 gap-px overflow-hidden rounded-full">
          {strip.segments.map((segment, index) => (
            <div
              key={index}
              title={[segment.label, segment.duration].filter(Boolean).join(": ")}
              className={cn("min-w-1 basis-0", statusTone(segment.status).dot)}
              style={{ flexGrow: segment.percent }}
            />
          ))}
        </div>
        {strip.gaps.length > 0 && (
          <div className="relative mt-0.5 h-1">
            {strip.gaps.map((gap) => (
              <div
                key={gap.startAt}
                title={`Unassigned Gap: ${gap.duration}`}
                className="absolute h-full min-w-1 rounded-full bg-neutral-900"
                style={{ left: `${gap.offset}%`, width: `${gap.percent}%` }}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mt-1 flex justify-between gap-3 text-neutral-500">
        <span>
          <span className="sr-only">From </span>
          {formatDate(strip.startAt)}
        </span>
        <span>
          <span className="sr-only">To </span>
          {formatDate(strip.endAt)}
        </span>
      </div>

      <ol aria-label="Statuses in order" className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
        {strip.segments.map((segment, index) => (
          <li key={index} className="flex items-center gap-1.5">
            <ToneDot tone={statusTone(segment.status)} />
            <span className="text-neutral-700">{segment.label}</span>
            {segment.duration && (
              <span className="text-neutral-500">{segment.duration}</span>
            )}
          </li>
        ))}
      </ol>

      {strip.gaps.length > 0 && (
        <ul aria-label="Unassigned Gaps" className="mt-2 space-y-1">
          {strip.gaps.map((gap) => (
            <li key={gap.startAt} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="h-1 w-3 rounded-full bg-neutral-900" />
              <span className="text-neutral-700">Unassigned Gap</span>
              <span className="text-neutral-500">
                {gap.duration}, from {formatDate(gap.startAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/**
 * The Status timeline of a Waiting or Handoff Insight's Task (IC-5). Mounted
 * only while the panel is open, so nothing is fetched before then.
 */
export function StatusTimelineStrip({
  taskId,
  markGaps,
}: {
  taskId: string;
  /** Handoff Insights also show where the Task had no Assignee. */
  markGaps: boolean;
}) {
  const history = useQuery({
    queryKey: queryKeys.taskStatusSegments(taskId),
    queryFn: () => getTaskStatusSegments(taskId),
  });
  const events = useQuery({
    queryKey: queryKeys.taskAssigneeEvents(taskId),
    queryFn: () => getTaskAssigneeEvents(taskId),
    enabled: markGaps,
  });

  if (history.isError || (markGaps && events.isError)) {
    return (
      <p role="alert" className="text-red-600">
        The Status timeline could not be loaded.
      </p>
    );
  }

  if (history.isPending || (markGaps && events.isPending)) {
    return (
      <p role="status" className="text-neutral-500">
        Loading Status timeline...
      </p>
    );
  }

  // The open stretch is measured up to when the history was fetched.
  const strip = buildStatusStrip(
    history.data,
    markGaps ? (events.data ?? []) : [],
    new Date(history.dataUpdatedAt).toISOString()
  );

  return (
    <div role="group" aria-label="Status timeline">
      <p className="mb-1.5 font-medium text-neutral-900">Status timeline</p>
      {strip ? (
        <Strip strip={strip} />
      ) : (
        <p className="text-neutral-500">No Task History to show.</p>
      )}
    </div>
  );
}
