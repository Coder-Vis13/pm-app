import type { ReactNode } from "react";
import { CalendarClock, Hourglass, Shuffle, Sparkles, UserRound, UserRoundX, type LucideIcon } from "lucide-react";

import { StatusBadge } from "@/components/task/ToneBadges";
import { INSIGHT_TYPE_LABELS, type InsightType } from "@/data/project-overview/formatters";
import { HERO_EXPLAINER } from "@/lib/landing-copy";
import { enterDelay } from "@/lib/reveal";

const INSIGHT_ICONS: Record<InsightType, LucideIcon> = {
  waiting: Hourglass,
  handoff: UserRoundX,
  focus: Shuffle,
};

/** When the card appears, and the gap before each Insight line after it. */
const CARD_DELAY_MS = 450;
const FIRST_LINE_DELAY_MS = 1100;
const LINE_STEP_MS = 260;

/**
 * The hero visual (ticket 16, revision 4): an explainer, not example data.
 * On top, a placeholder Task as a status board shows it; below, what
 * Flowsight's Insights show about it. Both halves are always visible. The
 * card appears first, then the lines one by one (`.landing-enter` animates
 * transform, opacity and filter only, and only when motion is allowed, so
 * with reduced motion everything is shown from the first paint).
 */
export function HeroExplainer() {
  return (
    <figure
      aria-label="What a status board shows about a Task, and what Flowsight shows"
      className="landing-glass-dark rounded-[28px] p-2 sm:p-2.5"
    >
      <div className="space-y-2 sm:space-y-2.5">
        <Panel caption={HERO_EXPLAINER.before}>
          <div className="landing-enter" style={enterDelay(CARD_DELAY_MS)}>
            <PlaceholderTask />
          </div>
        </Panel>

        <Panel caption={HERO_EXPLAINER.after} icon={<Sparkles className="size-3.5" aria-hidden />}>
          <ul className="divide-y divide-neutral-200/80">
            {HERO_EXPLAINER.insights.map(({ type, line }, i) => {
              const Icon = INSIGHT_ICONS[type];
              return (
                <li
                  key={type}
                  className="landing-enter flex items-start gap-3 py-3 first:pt-0 last:pb-0"
                  style={enterDelay(FIRST_LINE_DELAY_MS + i * LINE_STEP_MS)}
                >
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100">
                    <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                  </span>
                  <p className="text-[15px] leading-snug text-neutral-800">
                    <span className="block text-xs font-semibold tracking-wide text-brand-700 uppercase">
                      {INSIGHT_TYPE_LABELS[type]}
                    </span>
                    {line}
                  </p>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>
    </figure>
  );
}

function Panel({ caption, icon, children }: { caption: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-[20px] bg-white p-4 sm:p-5">
      <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-neutral-900">
        {icon && <span className="text-brand-600">{icon}</span>}
        {caption}
      </p>
      {children}
    </div>
  );
}

/** "A Task", not a specific one: its slots say what goes in them. */
function PlaceholderTask() {
  const { title, assignee } = HERO_EXPLAINER.task;
  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
      <span className="sr-only">A Task that is Blocked and Overdue.</span>
      <div aria-hidden>
        <p className="text-[15px] font-medium text-neutral-500">{title}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status="blocked" dot />
          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
            <CalendarClock className="size-3.5" aria-hidden />
            Overdue
          </span>
          <span className="ml-auto flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded-full bg-neutral-100 text-neutral-500 ring-1 ring-neutral-200">
              <UserRound className="size-3" strokeWidth={2} />
            </span>
            <span className="text-xs font-medium text-neutral-500">{assignee}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
