import { useId, useState } from "react";
import type { EvidenceSource } from "@/data/project-overview/formatters";
import type { EvidenceBar, InsightEvidence } from "@/lib/insight-evidence";
import { cn } from "@/lib/utils";
import { InProgressTasks } from "./InProgressTasks";
import { StatusTimelineStrip } from "./StatusTimelineStrip";

/**
 * One figure of a pair: its name, its bar and the figure itself. On a narrow card
 * the bar takes its own line, so it stays long enough to compare.
 */
function BarRow({
  name,
  bar,
  fill,
}: {
  name: string;
  bar: EvidenceBar;
  fill: string;
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 @2xs:contents">
      <dt className="text-neutral-500">{name}</dt>
      {/* The bar only draws the figure beside it, so screen readers skip it. */}
      <dd
        aria-hidden="true"
        className="col-span-2 row-start-2 h-1.5 rounded-full bg-neutral-100 @2xs:col-span-1 @2xs:row-start-auto"
      >
        <div
          className={cn("h-full rounded-full", fill)}
          style={{ width: `${bar.percent}%` }}
        />
      </dd>
      <dd className="text-right font-medium text-neutral-700">{bar.value}</dd>
    </div>
  );
}

/**
 * "See the evidence": a text button that opens the Insight's comparison bars,
 * then its Task's Status timeline or its Member's In Progress Tasks, closed by
 * default (IC-5). It sits above the card's open-the-Task click area, so using
 * it never opens the Task.
 */
export function EvidenceDisclosure({
  evidence,
  source,
  titleId,
  onTaskSelect,
}: {
  evidence: InsightEvidence;
  source: EvidenceSource | null;
  /** Names the card's Task or Member, to tell the buttons apart. */
  titleId: string;
  onTaskSelect?: (taskId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();

  return (
    <div className="relative z-10 mt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        aria-describedby={titleId}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className="cursor-pointer rounded-sm text-xs font-medium text-neutral-600 underline-offset-4 outline-none hover:text-neutral-900 hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        See the evidence <span aria-hidden="true">{open ? "▴" : "▾"}</span>
      </button>

      <div id={id} hidden={!open} className="@container mt-3 text-xs tabular-nums">
        <div className="grid gap-x-8 gap-y-3 @2xl:grid-cols-2">
          {evidence.barPairs.map((pair) => (
            <div
              key={pair.key}
              role="group"
              aria-labelledby={`${id}-${pair.key}`}
            >
              <p id={`${id}-${pair.key}`} className="mb-1 font-medium text-neutral-900">
                {pair.label}
              </p>
              <dl className="space-y-1.5 @2xs:grid @2xs:grid-cols-[5rem_1fr_6.5rem] @2xs:items-center @2xs:gap-x-2 @2xs:gap-y-1 @2xs:space-y-0">
                <BarRow name={evidence.subjectLabel} bar={pair.subject} fill="bg-brand-600" />
                <BarRow name={evidence.typicalLabel} bar={pair.typical} fill="bg-neutral-400" />
              </dl>
            </div>
          ))}
        </div>

        {/* Only while open, so closed cards fetch nothing. */}
        {open && source && (
          <div className="mt-4">
            {source.kind === "timeline" ? (
              <StatusTimelineStrip
                taskId={source.taskId}
                markGaps={source.markGaps}
              />
            ) : (
              <InProgressTasks
                projectId={source.projectId}
                memberId={source.memberId}
                onTaskSelect={onTaskSelect}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
