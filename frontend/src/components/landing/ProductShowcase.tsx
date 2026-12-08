import { useState } from "react";
import { Radar, Table2 } from "lucide-react";

import insightsShot from "@/assets/atlas-insights.webp";
import tasksShot from "@/assets/atlas-tasks.webp";
import { cn } from "@/lib/utils";

// Captured at 2x from the running demo (1440x900 CSS px viewport) with
// headless Chromium, then cropped to just the content that matters (the
// Insights and Workflow Signals panels; the Section heading and
// task table) at one shared size, and saved as WebP. To fit that size, the
// Insights shot leaves out two of the four cards the overview lists first.
const SHOT_WIDTH = 2288;
const SHOT_HEIGHT = 1724;

const VIEWS = [
  {
    id: "insights",
    label: "Insights",
    icon: Radar,
    src: insightsShot,
    alt: "Insights from the Atlas Mobile Launch overview, 9 in all. A Waiting Insight: Finalize API contract has been Idle for 10 working days in total across 4 periods, against a typical 5 hours, and holds up 3 Tasks. A Handoff Insight: Resolve payment-service integration waited 37 working days for a new Assignee and holds up 2 Tasks. Each has a Status timeline. Below, Workflow signals: 125 working days of idle time, 8 Handoffs and 2 people with a Focus Insight.",
  },
  {
    id: "tasks",
    label: "Task table",
    icon: Table2,
    src: tasksShot,
    alt: "The Build & Test Section of Atlas Mobile Launch as a task table: 14 Tasks, 3 of them Done. Each row shows its Assignee, Priority, Status such as Waiting, Blocked, In Progress or Done, Due Date with Overdue ones in red, and Dependency count; one Task is expanded to show its Subtask.",
  },
] as const;

type ViewId = (typeof VIEWS)[number]["id"];

/**
 * Real screenshots of the Atlas Mobile Launch demo in a minimal browser
 * frame (ticket 16). Two buttons above the frame cross-fade between the
 * overview's Insights and the task table; both images share a size, so the
 * frame never changes height.
 */
export function ProductShowcase() {
  const [active, setActive] = useState<ViewId>("insights");

  return (
    <figure className="relative mx-auto w-full">
      {/* The screen picker: two clear buttons above the frame. */}
      <div role="group" aria-label="Choose a screen" className="mb-5 flex justify-center gap-2">
        {VIEWS.map((view) => {
          const selected = view.id === active;
          const Icon = view.icon;
          return (
            <button
              key={view.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActive(view.id)}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium shadow-[0_1px_2px_rgb(0_0_0/0.06)] transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
                selected
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-neutral-300 bg-white text-neutral-800 hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700",
              )}
            >
              <Icon className="size-4" strokeWidth={1.75} aria-hidden />
              {view.label}
            </button>
          );
        })}
      </div>

      {/* A faint brand-tinted glow behind the frame. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[8%] top-10 bottom-0 -z-10 rounded-[50%] bg-[radial-gradient(ellipse_at_center,var(--color-brand-200)_0%,transparent_68%)] opacity-60 blur-3xl"
      />

      <div className="rounded-2xl border border-neutral-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-8px_rgb(var(--brand-shadow)/0.12),0_40px_80px_-24px_rgb(var(--brand-shadow)/0.18)]">
        <div aria-hidden className="flex gap-1.5 px-2.5 pt-1 pb-2.5">
          <span className="size-2.5 rounded-full bg-neutral-200" />
          <span className="size-2.5 rounded-full bg-neutral-200" />
          <span className="size-2.5 rounded-full bg-neutral-200" />
        </div>

        <div className="grid overflow-hidden rounded-[10px] border border-neutral-200/70">
          {VIEWS.map((view, i) => {
            const shown = view.id === active;
            return (
              <img
                key={view.id}
                src={view.src}
                alt={shown ? view.alt : ""}
                aria-hidden={!shown}
                width={SHOT_WIDTH}
                height={SHOT_HEIGHT}
                decoding="async"
                fetchPriority={i === 0 ? "high" : "low"}
                className={cn(
                  "col-start-1 row-start-1 h-auto w-full transition-[opacity,transform,filter] duration-700 ease-(--ease-out-expo)",
                  shown ? "opacity-100" : "scale-[1.015] opacity-0 blur-[2px]",
                )}
              />
            );
          })}
        </div>
      </div>
    </figure>
  );
}
