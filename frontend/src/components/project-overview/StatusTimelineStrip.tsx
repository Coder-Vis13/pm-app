import type { ComponentProps } from "react";
import { useQuery } from "@tanstack/react-query";
import { getTaskAssigneeEvents, getTaskStatusSegments } from "@/api/history";
import { formatDate } from "@/components/task-detail-dialog/task-detail-dialog-utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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

/** Dark stripes over the Status colour: the Task had no Assignee here. */
const UNASSIGNED_STRIPES =
  "bg-[repeating-linear-gradient(135deg,rgb(23_23_23/0.7)_0_2px,transparent_2px_5px)]";

/** A mark on the strip that names itself, with its duration, on hover. */
function Mark({
  text,
  ...props
}: { text: string } & Pick<ComponentProps<"div">, "className" | "style">) {
  return (
    <Tooltip>
      <TooltipTrigger delay={0} closeOnClick={false} render={<div {...props} />} />
      <TooltipContent className="px-2 py-1 text-[11px] tabular-nums">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

/** One colour in the key under the strip. */
function Key({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span className={cn("size-2 rounded-[2px]", swatch)} />
      {label}
    </span>
  );
}

function Strip({ strip }: { strip: StatusStrip }) {
  // Each Status once, in the order the Task first reached it.
  const statuses = [
    ...new Map(strip.segments.map((s) => [s.status, s.label])),
  ];

  return (
    <>
      {/* The picture only draws what the lists below say, so screen readers skip it. */}
      <div aria-hidden="true">
        {/* Above the card's open-the-Task click area, so it can be hovered. */}
        <div className="relative isolate z-10 h-2.5 overflow-hidden rounded-full">
          {strip.segments.map((segment, index) => (
            <Mark
              key={index}
              text={[segment.label, segment.duration].filter(Boolean).join(" · ")}
              className={cn(
                "absolute h-full hover:brightness-110",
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
          {strip.gaps.map((gap) => (
            <Mark
              key={gap.startAt}
              text={`Unassigned · ${gap.duration}`}
              className={cn("absolute h-full", UNASSIGNED_STRIPES)}
              style={{ ...placement(gap), zIndex: 200 }}
            />
          ))}
        </div>

        {/* The key sits between the two dates, or below them on a narrow card. */}
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-neutral-500">
          <span>{formatDate(strip.startAt)}</span>
          <div className="order-last flex w-full flex-wrap justify-center gap-x-3 gap-y-1 @lg:order-none @lg:w-auto">
            {statuses.map(([status, label]) => (
              <Key key={status} swatch={statusTone(status).dot} label={label} />
            ))}
            {strip.gaps.length > 0 && (
              <Key
                swatch={cn("bg-neutral-200", UNASSIGNED_STRIPES)}
                label="Unassigned"
              />
            )}
          </div>
          <span>{formatDate(strip.endAt)}</span>
        </div>
      </div>

      <div className="sr-only">
        <p>
          From {formatDate(strip.startAt)} to {formatDate(strip.endAt)}
        </p>
        <ol aria-label="Statuses in order">
          {strip.segments.map((segment, index) => (
            <li key={index}>
              {segment.label} {segment.duration}
            </li>
          ))}
        </ol>
        {strip.gaps.length > 0 && (
          <ul aria-label="Unassigned Gaps">
            {strip.gaps.map((gap) => (
              <li key={gap.startAt}>
                {gap.duration}, from {formatDate(gap.startAt)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/**
 * The Status timeline of a Waiting or Handoff Insight's Task (IC-5), on the
 * face of its card. Only cards in the list are mounted, so hidden ones fetch
 * nothing.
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
  if (failed) {
    return <EvidenceLoadNotice subject="Status timeline" failed />;
  }
  if (segments.isPending || (markGaps && events.isPending)) {
    // As tall as the timeline, so the card doesn't jump when it arrives.
    return (
      <div role="status" className="h-[2.375rem]">
        <div className="h-2.5 rounded-full bg-neutral-100 motion-safe:animate-pulse" />
        <span className="sr-only">Loading Status timeline...</span>
      </div>
    );
  }

  // The open segment is measured up to when the segments were fetched.
  const strip = buildStatusStrip(
    segments.data,
    markGaps ? (events.data ?? []) : [],
    new Date(segments.dataUpdatedAt).toISOString()
  );

  return (
    <div role="group" aria-label="Status timeline">
      {strip ? (
        <Strip strip={strip} />
      ) : (
        <p className="text-neutral-500">No Task History to show.</p>
      )}
    </div>
  );
}
