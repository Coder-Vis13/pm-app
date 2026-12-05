import { revealDelay } from "@/lib/reveal";
import { TECH_STACK } from "@/lib/tech-stack";

/**
 * The "Built with" icons (ticket 16). Revision 2: each tool's name is always
 * shown under its icon, and each icon is always in its brand colour, so the
 * strip reads at a glance and no two marks look alike (Vite's and Supabase's
 * bolts differ by colour). Hovering lifts the tile.
 *
 * Nothing here is focusable: the icons do nothing, so ten empty tab stops
 * would only slow keyboard users down.
 */
export function TechStackStrip() {
  return (
    <ul
      aria-label="Tech stack"
      className="mx-auto grid max-w-[22rem] grid-cols-3 gap-x-2 gap-y-6 sm:max-w-none sm:grid-cols-5 lg:flex lg:justify-center lg:gap-x-4"
    >
      {TECH_STACK.map((tool, i) => (
        <li
          key={tool.id}
          data-reveal
          style={revealDelay(i * 45)}
          className="group/tool flex flex-col items-center gap-2.5 lg:w-24"
        >
          <span className="landing-tool-tile grid size-14 place-items-center rounded-2xl border border-neutral-200/80 bg-white shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
            <svg viewBox={tool.viewBox} aria-hidden className="size-7">
              <path d={tool.path} fill={tool.color} />
            </svg>
          </span>
          <span className="text-center text-[13px] leading-tight font-medium text-neutral-700">
            {tool.name}
          </span>
        </li>
      ))}
    </ul>
  );
}
