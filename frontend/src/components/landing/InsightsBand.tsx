import { Hourglass, Shuffle, UserRoundX, type LucideIcon } from "lucide-react";

import { revealDelay } from "@/lib/reveal";

/** What each Insight type looks for, in one plain line (docs/glossary.md). */
const INSIGHTS: { name: string; icon: LucideIcon; body: string }[] = [
  {
    name: "Waiting",
    icon: Hourglass,
    body: "Tasks sitting Idle far longer than the rest of the Project.",
  },
  {
    name: "Handoff",
    icon: UserRoundX,
    body: "Tasks that change hands often, or sit with no Assignee in between.",
  },
  {
    name: "Focus",
    icon: Shuffle,
    body: "Members with unusually many In Progress Tasks or Tasks Started.",
  },
];

/**
 * The Insights explainer at the foot of the hero's burgundy block (ticket 16):
 * what each Insight type looks for, with no example figures.
 */
export function InsightsBand() {
  return (
    <section
      aria-labelledby="insights-heading"
      className="grid gap-8 border-t border-white/15 pt-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,2fr)] lg:gap-12"
    >
      <div data-reveal>
        <p className="text-sm font-semibold tracking-wide text-brand-200 uppercase">Insights</p>
        <h2
          id="insights-heading"
          className="mt-3 text-2xl leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-3xl"
        >
          Your Task History, read for you.
        </h2>
        <p className="mt-3 text-pretty text-white/80">
          Flowsight compares every Task and Member with the rest of the Project and flags what
          stands out.
        </p>
      </div>

      <ul className="grid gap-6 sm:grid-cols-3 sm:gap-5">
        {INSIGHTS.map(({ name, icon: Icon, body }, i) => (
          <li key={name} data-reveal style={revealDelay(i * 90)}>
            <span className="grid size-10 place-items-center rounded-xl bg-white/10 text-brand-100 ring-1 ring-white/15">
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            <h3 className="mt-4 text-base font-semibold">{name}</h3>
            <p className="mt-1.5 text-[15px] leading-relaxed text-pretty text-white/80">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
