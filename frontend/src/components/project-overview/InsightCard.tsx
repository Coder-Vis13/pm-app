import { ArrowUpRight } from "lucide-react";
import type { InsightCardViewModel } from "@/data/project-overview/formatters";
import { InsightIconTile } from "@/components/insights/InsightIconTile";
import { StatusBadge } from "@/components/task/ToneBadges";

interface InsightCardProps {
  card: InsightCardViewModel;
  onTaskSelect?: (taskId: string) => void;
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

      <h4 className="mb-1 text-sm font-medium text-neutral-900">{card.title}</h4>
      <p className="mb-2 text-sm tabular-nums text-neutral-700">{card.metric}</p>
      <p className="mt-auto text-sm leading-relaxed text-neutral-500">
        {card.explanation}
      </p>
      {card.comparison && (
        <p className="mt-2 text-xs font-medium tabular-nums text-neutral-700">
          {card.comparison}
        </p>
      )}
    </>
  );

  const className =
    "group flex h-full flex-col rounded-lg border border-neutral-200 bg-white p-4 text-left transition-[translate,box-shadow,border-color,background-color] duration-200 ease-soft sm:p-5";

  if (!card.taskId) {
    return <div className={className}>{content}</div>;
  }

  return (
    <button
      type="button"
      onClick={() => onTaskSelect?.(card.taskId!)}
      className={`${className} hover:border-neutral-300 hover:shadow-sm motion-safe:hover:-translate-y-0.5`}
    >
      {content}
    </button>
  );
}
