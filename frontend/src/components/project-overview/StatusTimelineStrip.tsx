import { useQuery } from "@tanstack/react-query";
import { getTaskAssigneeEvents, getTaskStatusSegments } from "@/api/history";
import { ToneDot } from "@/components/task/ToneBadges";
import { formatDate } from "@/components/task-detail-dialog/task-detail-dialog-utils";
import { queryKeys } from "@/lib/query-keys";
import {
  buildStatusStrip,
  type StatusStrip,
  type StripSpan,
} from "@/lib/status-strip";
import { statusTone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { EvidenceLoadNotice } from "./EvidenceLoadNotice";

/**
 * Segments and gap marks share this, so they line up. The narrowest still show,
 * and none reaches past either end of the strip.
 */
function placement({ offset, percent }: StripSpan) {
  const narrowest = "0.25rem";
  return {
    left: `min(${offset}%, 100% - ${narrowest})`,
    width: `max(${percent}%, ${narrowest})`,
  };
}

function Strip({ strip }: { strip: StatusStrip }) {
  return (
    <>
      {/* The strip only draws what the lists below say, so screen readers skip it. */}
      <div aria-hidden="true">
        <div className="relative isolate h-2 overflow-hidden rounded-full">
          {strip.segments.map((segment, index) => (
            <div
              key={index}
              title={[segment.label, segment.duration].filter(Boolean).join(": ")}
              className={cn(
                "absolute h-full",
                index > 0 && "border-l border-white",
                statusTone(segment.status).dot
              )}
              // Narrower segments go on top, so none is hidden by its neighbour.
              style={{
                ...placement(segment),
                zIndex: Math.round(100 - segment.percent),
              }}
            />
          ))}
        </div>
        {strip.gaps.length > 0 && (
          <div className="relative mt-0.5 h-1">
            {strip.gaps.map((gap) => (
              <div
                key={gap.startAt}
                title={`Unassigned Gap: ${gap.duration}`}
                className="absolute h-full rounded-full bg-neutral-900"
                style={placement(gap)}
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
  const segments = useQuery({
    queryKey: queryKeys.taskStatusSegments(taskId),
    queryFn: () => getTaskStatusSegments(taskId),
  });
  const events = useQuery({
    queryKey: queryKeys.taskAssigneeEvents(taskId),
    queryFn: () => getTaskAssigneeEvents(taskId),
    enabled: markGaps,
  });

  const failed = segments.isError || (markGaps && events.isError);
  if (failed || segments.isPending || (markGaps && events.isPending)) {
    return <EvidenceLoadNotice subject="Status timeline" failed={failed} />;
  }

  // The open segment is measured up to when the segments were fetched.
  const strip = buildStatusStrip(
    segments.data,
    markGaps ? (events.data ?? []) : [],
    new Date(segments.dataUpdatedAt).toISOString()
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
