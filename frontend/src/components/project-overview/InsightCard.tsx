import { ArrowUpRight } from "lucide-react";
import type { InsightCardViewModel } from "@/data/project-overview/formatters";
import type { BaselineComparison } from "@/lib/insight-comparison";
import { InsightIconTile } from "@/components/insights/InsightIconTile";
import { StatusBadge } from "@/components/task/ToneBadges";

interface InsightCardProps {
  card: InsightCardViewModel;
  onTaskSelect?: (taskId: string) => void;
}

/** This Insight's figure beside the typical one, aligned across a row of cards. */
function ComparisonPanel({ comparison }: { comparison: BaselineComparison }) {
  return (
    <div className="mt-auto w-full pt-4">
      <dl className="grid grid-cols-2 gap-3 border-t border-neutral-100 pt-3 tabular-nums">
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
    </div>
  );
}

export function InsightCard({
  card,
  onTaskSelect,
}: InsightCardProps) {
  const content = (
    <>
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-neutral-500">
          <InsightIconTile type={card.type} />
          {card.typeLabel}
          {card.taskDone && <StatusBadge status="done" />}
        </span>
        {card.taskId && (
          <ArrowUpRight
            className="size-3.5 shrink-0 text-neutral-300 transition-colors group-hover:text-neutral-500"
            strokeWidth={1.75}
          />
        )}
      </div>

      <h4 className="mb-1 text-[15px] font-semibold tracking-tight text-neutral-900">
        {card.title}
      </h4>
      <p className="text-sm leading-relaxed text-neutral-500">
        {card.explanation}
      </p>
      {card.comparison && <ComparisonPanel comparison={card.comparison} />}
    </>
  );

  const className =
    "group flex h-full flex-col rounded-xl border border-neutral-200 bg-white p-4 text-left transition-[translate,box-shadow,border-color,background-color] duration-200 ease-soft sm:p-5";

  if (!card.taskId) {
    return <div className={className}>{content}</div>;
  }

  return (
    <button
      type="button"
      onClick={() => onTaskSelect?.(card.taskId!)}
      className={`${className} hover:border-neutral-300 hover:shadow-md motion-safe:hover:-translate-y-0.5`}
    >
      {content}
    </button>
  );
}
