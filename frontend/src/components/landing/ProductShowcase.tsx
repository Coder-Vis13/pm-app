import { useState } from "react";

import overviewShot from "@/assets/atlas-overview.webp";
import tasksShot from "@/assets/atlas-tasks.webp";
import { cn } from "@/lib/utils";

// Captured at 2x from the running app (1440x900 CSS px viewport).
const SHOT_WIDTH = 2880;
const SHOT_HEIGHT = 1800;

const VIEWS = [
  {
    id: "overview",
    label: "Project overview",
    src: overviewShot,
    alt: "Flowsight's overview of the Atlas Mobile Launch Project: Project Health rated Critical, with its reasons: Tasks that are Waiting or Blocked, Overdue Tasks and Tasks with Open Dependencies. Beside it, 25% Progress and a breakdown of Tasks by Status.",
  },
  {
    id: "tasks",
    label: "Task table",
    src: tasksShot,
    alt: "The Engineering Section of Atlas Mobile Launch as a task table: Tasks with Assignees, Priority, Status badges such as Waiting, In Progress and Blocked, Due Dates and Dependency counts.",
  },
] as const;

type ViewId = (typeof VIEWS)[number]["id"];

/**
 * Real screenshots of the Atlas Mobile Launch demo in a minimal browser
 * frame (ticket 16). A two-way toggle cross-fades between the overview and the task
 * table; both images share a size, so the frame never changes height.
 */
export function ProductShowcase() {
  const [active, setActive] = useState<ViewId>("overview");

  return (
    <figure className="relative mx-auto w-full max-w-[1120px]">
      {/* A faint brand-tinted glow behind the frame. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-[8%] -top-10 bottom-0 -z-10 rounded-[50%] bg-[radial-gradient(ellipse_at_center,var(--color-brand-200)_0%,transparent_68%)] opacity-60 blur-3xl"
      />

      <div className="landing-frame rounded-2xl border border-neutral-200/80 bg-white p-1.5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-8px_rgb(var(--brand-shadow)/0.12),0_40px_80px_-24px_rgb(var(--brand-shadow)/0.18)]">
        <div className="flex items-center gap-3 px-2.5 pt-1 pb-2.5">
          <div aria-hidden className="hidden gap-1.5 sm:flex">
            <span className="size-2.5 rounded-full bg-neutral-200" />
            <span className="size-2.5 rounded-full bg-neutral-200" />
            <span className="size-2.5 rounded-full bg-neutral-200" />
          </div>
          <div
            role="group"
            aria-label="Choose a screen"
            className="mx-auto flex rounded-lg bg-neutral-100 p-0.5 text-xs font-medium"
          >
            {VIEWS.map((view) => {
              const selected = view.id === active;
              return (
                <button
                  key={view.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActive(view.id)}
                  className={cn(
                    "rounded-md px-3 py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                    selected
                      ? "bg-white text-neutral-900 shadow-[0_1px_2px_rgb(0_0_0/0.08)]"
                      : "text-neutral-600 hover:text-neutral-900",
                  )}
                >
                  {view.label}
                </button>
              );
            })}
          </div>
          {/* Balances the dots so the toggle sits in the true centre. */}
          <div aria-hidden className="hidden w-[42px] sm:block" />
        </div>

        <div className="grid overflow-hidden rounded-[10px] border border-neutral-200/70"
        >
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

      <figcaption className="mt-5 text-center text-sm text-neutral-500">
        Real screens from the demo: the same Atlas Mobile Launch Project you get when you
        click Try the demo.
      </figcaption>
    </figure>
  );
}
