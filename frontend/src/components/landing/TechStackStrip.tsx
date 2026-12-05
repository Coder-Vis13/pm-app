import type { CSSProperties } from "react";

import { TECH_STACK } from "@/lib/tech-stack";

/**
 * The "Built with" icons (ticket 16). Each icon is grey until hovered or
 * focused, then cross-fades to its brand colour and shows its name. The
 * colour change is an opacity fade between two stacked paths, so only
 * opacity and transform animate.
 */
export function TechStackStrip() {
  return (
    <ul
      aria-label="Tech stack"
      className="mx-auto flex max-w-[18.5rem] flex-wrap items-center justify-center gap-x-3 gap-y-4 sm:max-w-none sm:gap-x-5"
    >
      {TECH_STACK.map((tool, i) => (
        <li
          key={tool.id}
          data-reveal
          style={{ "--reveal-delay": `${i * 45}ms` } as CSSProperties}
        >
          <span
            role="img"
            aria-label={tool.name}
            tabIndex={0}
            className="group/tool relative grid size-12 place-items-center rounded-xl text-neutral-500 outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="landing-tool size-7 transition-transform duration-500 ease-(--ease-out-expo) group-hover/tool:-translate-y-0.5 group-focus-visible/tool:-translate-y-0.5"
            >
              <path d={tool.path} fill="currentColor" className="landing-tool-mono" />
              <path d={tool.path} fill={tool.color} className="landing-tool-color" />
            </svg>
            <span
              aria-hidden
              className="landing-tooltip pointer-events-none absolute bottom-full left-1/2 mb-1.5 rounded-md bg-neutral-900 px-2 py-1 text-xs font-medium whitespace-nowrap text-white shadow-sm"
            >
              {tool.name}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
