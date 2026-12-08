import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
  InsightCardViewModel,
  InsightFilter,
} from "@/data/project-overview/formatters";
import {
  activeInsightFilter,
  insightChips,
  insightPanelView,
} from "@/lib/insight-chips";
import { cn } from "@/lib/utils";
import { InsightCard } from "./InsightCard";
import { SectionLabel } from "./shared";

interface ProjectInsightsProps {
  cards: InsightCardViewModel[];
  totalCount: number;
  onTaskSelect?: (taskId: string) => void;
}

export function ProjectInsights({
  cards,
  totalCount,
  onTaskSelect,
}: ProjectInsightsProps) {
  const [chosen, setChosen] = useState<InsightFilter>("all");
  const [expanded, setExpanded] = useState(false);
  const chips = insightChips(cards);
  const filter = activeInsightFilter(chips, chosen);
  const { visible, showAllCount } = insightPanelView(cards, filter, expanded);

  return (
    <div className="space-y-4">
      <SectionLabel
        action={
          <span className="text-xs font-normal tabular-nums text-neutral-500 normal-case tracking-normal">
            {totalCount} Insight{totalCount === 1 ? "" : "s"}
          </span>
        }
      >
        Insights
      </SectionLabel>

      {/* Selected = the sidebar's selection tint (ticket 21): fill, border,
          text colour and weight all change, so it doesn't rely on colour. */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter Insights">
        {chips.map((chip) => {
          const selected = filter === chip.id;
          return (
            <button
              key={chip.id}
              type="button"
              aria-pressed={selected}
              disabled={chip.disabled}
              onClick={() => {
                setChosen(chip.id);
                setExpanded(false);
              }}
              className={cn(
                "inline-flex h-7 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected
                  ? "border-brand-200 bg-brand-50 font-medium text-brand-700"
                  : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900",
                "disabled:cursor-not-allowed disabled:bg-white disabled:text-neutral-400 disabled:hover:bg-white"
              )}
            >
              {chip.label}
              <span
                className={cn(
                  "tabular-nums",
                  selected ? "text-brand-600" : "text-neutral-400"
                )}
              >
                {chip.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Cards in a row share a height, except beside one with its evidence
          open: the neighbour keeps its own height instead of stretching. */}
      <div
        id="project-insight-cards"
        className="grid gap-3 sm:grid-cols-2 sm:[&>*:nth-child(odd):has([data-evidence-open])+*]:self-start sm:[&>*:nth-child(odd):has(+*_[data-evidence-open])]:self-start"
      >
        {visible.map((card) => (
          <InsightCard
            key={card.id}
            card={card}
            onTaskSelect={onTaskSelect}
          />
        ))}
      </div>

      {showAllCount !== null && (
        <div className="pt-1">
          <Button
            variant="link"
            className="h-auto px-0 text-sm text-neutral-600"
            aria-expanded={expanded}
            aria-controls="project-insight-cards"
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? "Show fewer" : `Show all (${showAllCount})`}
          </Button>
        </div>
      )}
    </div>
  );
}
