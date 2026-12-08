import { Link } from "react-router";
import { Layers } from "lucide-react";

import { LANDING_PATH } from "@/lib/app-route";
import { cn } from "@/lib/utils";

const TILE_BY_TONE = {
  /** On the landing page's burgundy hero. */
  onDark: "bg-white text-brand-700",
  /** On a light page. */
  onLight: "bg-brand-700 text-white",
} as const;

/** The Flowsight mark and name, linking to the landing page. */
export function LogoLink({
  tone,
  className,
}: {
  tone: keyof typeof TILE_BY_TONE;
  className?: string;
}) {
  return (
    <Link
      to={LANDING_PATH}
      className={cn("flex items-center gap-2.5 rounded-md text-[16px] font-semibold tracking-tight", className)}
    >
      <span className={cn("grid size-7 place-items-center rounded-lg shadow-sm", TILE_BY_TONE[tone])}>
        <Layers className="size-4" strokeWidth={2} aria-hidden />
      </span>
      Flowsight
    </Link>
  );
}
