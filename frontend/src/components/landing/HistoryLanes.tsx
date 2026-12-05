import type { CSSProperties } from "react";

import type { AssigneeSegment, LaneSegment, StatusSegment } from "@/lib/insight-showcase";
import { statusTone } from "@/lib/tones";
import { cn } from "@/lib/utils";

const ASSIGNEE_FILL: Record<AssigneeSegment["kind"], string> = {
  none: "bg-neutral-200",
  assignee: "bg-brand-500",
  gap: "landing-gap-stripes",
};

/**
 * One Task's Task History as two lanes drawn to the same scale: its Status
 * and its Assignees over time (ticket 16). The bars are decoration; each
 * lane's legend carries the same facts as text.
 */
export function HistoryLanes({
  statusLane,
  assigneeLane,
  active,
}: {
  statusLane: StatusSegment[];
  assigneeLane: AssigneeSegment[];
  /** Grows the bars in when the lanes come into view. */
  active: boolean;
}) {
  return (
    <div className="space-y-3">
      <Lane
        title="Status"
        segments={statusLane}
        fill={(segment) => statusTone(segment.status).dot}
        active={active}
      />
      <Lane
        title="Assignees"
        segments={assigneeLane}
        fill={(segment) => ASSIGNEE_FILL[segment.kind]}
        active={active}
      />
    </div>
  );
}

function Lane<T extends LaneSegment>({
  title,
  segments,
  fill,
  active,
}: {
  title: string;
  segments: T[];
  fill: (segment: T) => string;
  active: boolean;
}) {
  return (
    <div>
      <p className="text-[11px] font-medium tracking-wide text-neutral-500 uppercase">{title}</p>
      <div aria-hidden className="mt-1.5 flex h-2.5 gap-0.5">
        {segments.map((segment, i) => (
          <span
            key={i}
            className={cn(
              "landing-lane-bar h-full origin-left rounded-full",
              fill(segment),
              active ? "scale-x-100" : "scale-x-0",
            )}
            style={
              {
                width: `${segment.share}%`,
                "--bar-delay": `${150 + i * 140}ms`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <ol className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-neutral-600">
        {segments.map((segment, i) => (
          <li key={i} className="flex items-center gap-1.5">
            <span aria-hidden className={cn("size-2 shrink-0 rounded-full", fill(segment))} />
            {segment.label}
            <span className="text-neutral-500 tabular-nums">{segment.hours}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
