import { useId } from "react";
import { ArrowUpRight, Workflow } from "lucide-react";
import type { InsightCardViewModel } from "@/data/project-overview/formatters";
import type { BaselineComparison } from "@/lib/insight-comparison";
import { InsightIconTile } from "@/components/insights/InsightIconTile";
import { StatusBadge } from "@/components/task/ToneBadges";
import { usePrefetch } from "@/lib/use-prefetch";
import { cn } from "@/lib/utils";
import { EvidenceDisclosure } from "./EvidenceDisclosure";
import { StatusTimelineStrip } from "./StatusTimelineStrip";

interface InsightCardProps {
  card: InsightCardViewModel;
  onTaskSelect?: (taskId: string) => void;
}

/** This Insight's figure beside the typical one. */
function ComparisonPanel({ comparison }: { comparison: BaselineComparison }) {
  return (
    <dl className="grid grid-cols-2 gap-3 border-t border-neutral-100 pt-3 tabular-nums @2xl:border-t-0 @2xl:border-l @2xl:py-0.5 @2xl:pl-5">
      <div className="flex flex-col justify-between gap-0.5">
        <dt className="text-xs text-neutral-500">{comparison.label}</dt>
        <dd className="text-sm font-semibold text-brand-700">
          {comparison.value}
        </dd>
      </div>
      <div className="flex flex-col justify-between gap-0.5">
        <dt className="text-xs text-neutral-500">{comparison.typicalLabel}</dt>
        <dd className="text-sm font-medium text-neutral-700">
          {comparison.typical}
        </dd>
      </div>
    </dl>
  );
}

export function InsightCard({
  card,
  onTaskSelect,
}: InsightCardProps) {
  const titleId = useId();
  const prefetch = usePrefetch();
  const { taskId, evidenceSource: source } = card;

  return (
    <div
      className={cn(
        "group @container relative rounded-xl border border-neutral-200 bg-white p-4 transition-[translate,box-shadow,border-color,background-color] duration-200 ease-soft sm:p-5",
        taskId &&
          "hover:border-neutral-300 hover:shadow-md motion-safe:hover:-translate-y-0.5"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500">
          <InsightIconTile type={card.type} />
          {card.typeLabel}
          {card.taskDone && <StatusBadge status="done" />}
        </span>
        <span className="flex shrink-0 items-center gap-3">
          {/* What to fix first, so it sits apart from the text and lines up
              down the list. */}
          {card.heldUp && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50/60 px-2.5 py-0.5 text-xs font-medium text-brand-700 tabular-nums">
              <Workflow className="size-3" strokeWidth={1.75} aria-hidden />
              {card.heldUp}
            </span>
          )}
          {taskId && (
            <ArrowUpRight
              className="size-3.5 text-neutral-300 transition-colors group-hover:text-neutral-500"
              strokeWidth={1.75}
            />
          )}
        </span>
      </div>

      {/* Wide cards set the figures beside the text, in a column of fixed width
          so they line up down the list. */}
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_20rem] @2xl:items-center @2xl:gap-6">
        <div>
          <h4
            id={titleId}
            className="mb-1 text-[15px] font-semibold tracking-tight text-neutral-900"
          >
            {taskId ? (
              // Stretched over the whole card, so clicking anywhere on it opens
              // the Task. A button can't wrap the card: it would hold the
              // evidence button.
              <button
                type="button"
                onClick={() => onTaskSelect?.(taskId)}
                {...prefetch({ type: "task", taskId })}
                className="text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
              >
                {card.title}
              </button>
            ) : (
              card.title
            )}
          </h4>
          <p className="text-sm leading-relaxed text-neutral-500">
            {card.explanation}
          </p>
        </div>
        {card.comparison && <ComparisonPanel comparison={card.comparison} />}
      </div>

      {source?.kind === "timeline" && (
        <div className="mt-4 text-xs tabular-nums">
          <StatusTimelineStrip
            taskId={source.taskId}
            markGaps={source.markGaps}
          />
        </div>
      )}

      {card.evidence && (
        <EvidenceDisclosure
          evidence={card.evidence}
          source={source?.kind === "in-progress" ? source : null}
          titleId={titleId}
          onTaskSelect={onTaskSelect}
        />
      )}
    </div>
  );
}
