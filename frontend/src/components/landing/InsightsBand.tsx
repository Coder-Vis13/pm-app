import type { CSSProperties, ReactNode } from "react";
import { Hourglass, Shuffle, UserRoundX, type LucideIcon } from "lucide-react";

import { CONTAINER } from "@/components/landing/styles";
import { ATLAS, ATLAS_SHOWCASE } from "@/data/landing/atlas";
import { revealDelay } from "@/lib/reveal";
import { cn } from "@/lib/utils";

interface Panel {
  id: "waiting" | "handoff" | "focus";
  name: string;
  icon: LucideIcon;
  /** The panel's accent: icon tile, big number and hover glow. */
  tile: string;
  figure: string;
  glow: string;
  number: string;
  unit: string;
  body: ReactNode;
}

const { task, waiting, handoff, focus } = ATLAS;

const PANELS: Panel[] = [
  {
    id: "waiting",
    name: "Waiting Insight",
    icon: Hourglass,
    tile: "bg-amber-300/15 text-amber-200 ring-amber-200/25",
    figure: "text-amber-200",
    glow: "var(--color-amber-300)",
    number: ATLAS_SHOWCASE.waiting.figure,
    unit: "Working Hours Idle",
    body: (
      <>
        &lsquo;{task.title}&rsquo; has been Blocked in{" "}
        {waiting.idlePeriods === 1 ? "one idle period" : `${waiting.idlePeriods} idle periods`} that
        hasn&rsquo;t ended
        {waiting.moreIdleThanRestOfProject
          ? ", with more Idle Time than every other Task in the Project combined."
          : "."}
      </>
    ),
  },
  {
    id: "handoff",
    name: "Handoff Insight",
    icon: UserRoundX,
    tile: "bg-rose-300/15 text-rose-200 ring-rose-200/25",
    figure: "text-rose-200",
    glow: "var(--color-rose-400)",
    number: ATLAS_SHOWCASE.handoff.figure,
    unit: "Working Hours with no Assignee",
    body: (
      <>
        The same Task again: {handoff.from} came off it, and {handoff.to} picked it up{" "}
        {ATLAS_SHOWCASE.handoff.workingDays} working days later.{" "}
        {handoff.handoffs === 1 ? "One Handoff" : `${handoff.handoffs} Handoffs`}, with an
        Unassigned Gap in between.
      </>
    ),
  },
  {
    id: "focus",
    name: "Focus Insight",
    icon: Shuffle,
    tile: "bg-sky-300/15 text-sky-200 ring-sky-200/25",
    figure: "text-sky-200",
    glow: "var(--color-sky-400)",
    number: String(focus.inProgress),
    unit: "In Progress Tasks at once",
    body: (
      <>
        Plus {focus.tasksStarted} Tasks Started: unusually many for one Member of this Project. In
        the demo, that Member is you.
      </>
    ),
  },
];

/**
 * The full-bleed Insights band after the hero (ticket 16, revision 2, concept
 * E): one panel per Insight type, each with a real figure from Atlas Mobile
 * Launch as the Insight pipeline computes it.
 */
export function InsightsBand() {
  return (
    <section
      aria-labelledby="insights-heading"
      className="landing-band landing-grain relative isolate overflow-hidden bg-brand-900 py-20 text-white sm:py-24"
    >
      <div aria-hidden className="landing-band-aurora pointer-events-none absolute inset-0 -z-10" />

      <div className={CONTAINER}>
        <div data-reveal className="max-w-3xl">
          <p className="text-sm font-semibold tracking-wide text-rose-200 uppercase">Insights</p>
          <h2
            id="insights-heading"
            className="mt-4 text-4xl leading-[1.05] font-semibold tracking-[-0.03em] text-balance sm:text-5xl md:text-6xl"
          >
            Your Task History, read for you.
          </h2>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-pretty text-white/80">
            Flowsight compares every Task and Member with the rest of its Project, and flags the
            ones that stand out. These are the three Insights it raises on {ATLAS.project}, the
            Project you get in the demo.
          </p>
        </div>

        <ul className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
          {PANELS.map((panel, i) => (
            <li key={panel.id} data-reveal style={revealDelay(i * 110)}>
              <InsightPanel panel={panel} />
            </li>
          ))}
        </ul>

        <p data-reveal className="mt-8 max-w-3xl text-sm leading-relaxed text-white/70">
          Hours are Working Hours: Monday to Friday, 09:00 to 17:00 UTC. Idle Time keeps counting
          while the Task stays Blocked, so the demo may show more.
        </p>
      </div>
    </section>
  );
}

function InsightPanel({ panel }: { panel: Panel }) {
  const Icon = panel.icon;
  return (
    <div
      className="landing-glow-card relative flex h-full flex-col rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-sm sm:p-7"
      style={{ "--glow": panel.glow } as CSSProperties}
    >
      <div className="flex items-center gap-3">
        <span className={cn("grid size-10 place-items-center rounded-xl ring-1", panel.tile)}>
          <Icon className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <h3 className="text-base font-semibold">{panel.name}</h3>
      </div>
      <p className="mt-8 flex flex-col gap-2">
        <span
          className={cn(
            "text-6xl leading-none font-semibold tracking-[-0.04em] tabular-nums sm:text-7xl",
            panel.figure,
          )}
        >
          {panel.number}
        </span>
        <span className="text-[15px] font-medium text-white/90">{panel.unit}</span>
      </p>
      <p className="mt-5 text-[15px] leading-relaxed text-pretty text-white/80">{panel.body}</p>
    </div>
  );
}
