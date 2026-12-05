import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  filterIntelligenceCards,
  type IntelligenceCardViewModel,
  type IntelligenceFilter,
} from "@/data/project-overview/formatters";
import { activeInsightFilter, insightChips } from "@/lib/insight-chips";
import { cn } from "@/lib/utils";
import { IntelligenceCard } from "./IntelligenceCard";
import { SectionLabel } from "./shared";

interface ProjectIntelligenceProps {
  cards: IntelligenceCardViewModel[];
  totalCount: number;
  onTaskSelect?: (taskId: string) => void;
}

export function ProjectIntelligence({
  cards,
  totalCount,
  onTaskSelect,
}: ProjectIntelligenceProps) {
  const [chosen, setChosen] = useState<IntelligenceFilter>("all");
  const chips = insightChips(cards);
  const filter = activeInsightFilter(chips, chosen);
  const visible = filterIntelligenceCards(cards, filter).slice(0, 4);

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
              onClick={() => setChosen(chip.id)}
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

      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((card) => (
          <IntelligenceCard
            key={card.id}
            card={card}
            onTaskSelect={onTaskSelect}
          />
        ))}
      </div>

      {totalCount > 4 && (
        <div className="pt-1">
          <Button variant="link" className="h-auto px-0 text-sm text-neutral-600">
            View all {totalCount} Insights →
          </Button>
        </div>
      )}
    </div>
  );
}
