import { useEffect, useState, type ReactNode } from "react";
import { CalendarClock, Hourglass, Sparkles, UserRoundX } from "lucide-react";

import { HistoryLanes } from "@/components/landing/HistoryLanes";
import { PriorityBadge, StatusBadge } from "@/components/task/ToneBadges";
import { ATLAS, ATLAS_SHOWCASE } from "@/data/landing/atlas";
import { cn } from "@/lib/utils";

type View = "board" | "flowsight";

const VIEWS: { id: View; label: string }[] = [
  { id: "board", label: "On a status board" },
  { id: "flowsight", label: "In Flowsight" },
];

/** How long auto-play shows each view, and how many times it switches before stopping. */
const DWELL_MS: Record<View, number> = { board: 2600, flowsight: 6000 };
const AUTO_SWITCHES = 5;
/** Lets the hero's entrance finish before the first switch. */
const START_DELAY_MS = 1400;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * The hero visual (ticket 16, revision 2, concept A): one real Atlas Task as
 * a status board shows it, wiping into what Flowsight sees in its Task
 * History. It auto-plays a few times, pauses while hovered, and stops for
 * good once the visitor picks a view. With reduced motion it starts on
 * Flowsight's view and never switches by itself.
 */
export function TaskLens() {
  const [view, setView] = useState<View>(() =>
    prefersReducedMotion() ? "flowsight" : "board",
  );
  const [autoPlay, setAutoPlay] = useState(() => !prefersReducedMotion());
  const [hovered, setHovered] = useState(false);
  const [switches, setSwitches] = useState(0);

  useEffect(() => {
    if (!autoPlay || hovered || switches >= AUTO_SWITCHES) return;
    const wait = switches === 0 ? START_DELAY_MS + DWELL_MS.board : DWELL_MS[view];
    const timer = window.setTimeout(() => {
      setView((current) => (current === "board" ? "flowsight" : "board"));
      setSwitches((n) => n + 1);
    }, wait);
    return () => window.clearTimeout(timer);
  }, [autoPlay, hovered, switches, view]);

  const choose = (next: View) => {
    setAutoPlay(false);
    setView(next);
  };

  const showFlowsight = view === "flowsight";

  return (
    <div
      className="landing-glass relative rounded-[28px] p-2 sm:p-2.5"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <div className="flex items-center justify-between gap-3 px-2 pt-1 pb-3 sm:px-3">
        <p className="hidden text-xs font-medium text-neutral-600 sm:block">
          {ATLAS.project} · {ATLAS.task.section}
        </p>
        <div
          role="group"
          aria-label="Choose a view of this Task"
          className="flex w-full rounded-full bg-neutral-950/[0.06] p-0.5 text-xs font-medium sm:w-auto"
        >
          {VIEWS.map((option) => {
            const selected = option.id === view;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => choose(option.id)}
                className={cn(
                  "flex-1 rounded-full px-3 py-1.5 whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:flex-none",
                  selected
                    ? option.id === "flowsight"
                      ? "bg-brand-600 text-white shadow-sm"
                      : "bg-white text-neutral-900 shadow-sm"
                    : "text-neutral-700 hover:text-neutral-950",
                )}
              >
                {option.id === "flowsight" && (
                  <Sparkles className="mr-1 -mt-px inline size-3" aria-hidden />
                )}
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Both views share one grid cell, so the frame keeps the taller one's height. */}
      <div className="grid overflow-hidden rounded-[20px] bg-white">
        <div
          aria-hidden={showFlowsight}
          inert={showFlowsight}
          className={cn(
            "landing-lens-fade col-start-1 row-start-1 p-4 sm:p-5",
            showFlowsight && "opacity-0",
          )}
        >
          <BoardView />
        </div>

        {/* The wipe: the outer layer slides in from the left while its content
            slides the other way, so the content stays put and only the edge moves. */}
        <div
          aria-hidden={!showFlowsight}
          inert={!showFlowsight}
          className={cn(
            "landing-wipe col-start-1 row-start-1 overflow-hidden",
            showFlowsight ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <div
            className={cn(
              "landing-wipe h-full bg-white p-4 sm:p-5",
              showFlowsight ? "translate-x-0" : "translate-x-full",
            )}
          >
            <FlowsightView active={showFlowsight} />
          </div>
        </div>
      </div>
    </div>
  );
}

function TaskCard({ compact = false }: { compact?: boolean }) {
  const { task } = ATLAS;
  return (
    <div
      className={cn(
        "rounded-xl border border-neutral-200 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)]",
        compact ? "p-3" : "p-4",
      )}
    >
      <p className="text-[15px] leading-snug font-medium text-neutral-900">{task.title}</p>
      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={task.status} dot />
        <PriorityBadge priority={task.priority} />
        {task.overdue && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-red-700">
            <CalendarClock className="size-3.5" aria-hidden />
            Overdue
          </span>
        )}
        <span className="ml-auto flex items-center gap-1.5 text-xs text-neutral-600">
          {task.assignees.map((name) => (
            <span key={name} className="flex items-center gap-1.5">
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-full bg-brand-100 text-[9px] font-semibold text-brand-700"
              >
                {initials(name)}
              </span>
              {name}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("");
}

function BoardView() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 text-xs font-medium text-neutral-600">
        <span className="size-2 rounded-full bg-red-600" aria-hidden />
        Blocked
        <span className="text-neutral-400" aria-hidden>
          ·
        </span>
        <span className="font-normal">1 Task</span>
      </div>
      <div className="mt-3">
        <TaskCard />
      </div>
      {/* Ghost cards: the rest of a board, out of focus. */}
      <div aria-hidden className="mt-3 space-y-3 opacity-60">
        <div className="h-16 rounded-xl border border-dashed border-neutral-200 bg-neutral-50" />
        <div className="h-16 rounded-xl border border-dashed border-neutral-200 bg-neutral-50" />
      </div>
      <p className="mt-auto pt-5 text-sm text-neutral-600">
        A status board shows where this Task is: Blocked, and Overdue. Not how it got there.
      </p>
    </div>
  );
}

function FlowsightView({ active }: { active: boolean }) {
  const { waiting, handoff } = ATLAS;
  return (
    <div className="space-y-3">
      <TaskCard compact />

      <InsightRow
        icon={Hourglass}
        tile="bg-amber-100 text-amber-800"
        label="Waiting Insight"
      >
        <strong className="font-semibold text-neutral-900">
          {ATLAS_SHOWCASE.waiting.figure} Working Hours Idle
        </strong>{" "}
        in {waiting.idlePeriods === 1 ? "one idle period" : `${waiting.idlePeriods} idle periods`}{" "}
        that&rsquo;s still open
        {waiting.moreIdleThanRestOfProject && ": more than every other Task in the Project combined"}.
      </InsightRow>

      <InsightRow
        icon={UserRoundX}
        tile="bg-rose-100 text-rose-800"
        label="Handoff Insight"
      >
        {handoff.from} came off it, and it sat in a{" "}
        <strong className="font-semibold text-neutral-900">
          {ATLAS_SHOWCASE.handoff.figure}-hour Unassigned Gap
        </strong>{" "}
        until {handoff.to} picked it up.
      </InsightRow>

      <div className="rounded-xl border border-neutral-200 p-3">
        <p className="text-xs font-semibold text-neutral-800">Task History, to scale</p>
        <div className="mt-2.5">
          <HistoryLanes
            statusLane={ATLAS_SHOWCASE.statusLane}
            assigneeLane={ATLAS_SHOWCASE.assigneeLane}
            active={active}
          />
        </div>
      </div>
    </div>
  );
}

function InsightRow({
  icon: Icon,
  tile,
  label,
  children,
}: {
  icon: typeof Hourglass;
  tile: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-neutral-200 p-3">
      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tile)}>
        <Icon className="size-4" strokeWidth={2} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-neutral-800">{label}</p>
        <p className="mt-0.5 text-[13px] leading-snug text-neutral-700">{children}</p>
      </div>
    </div>
  );
}
