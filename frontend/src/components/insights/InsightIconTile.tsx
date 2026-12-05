import type { InsightType } from "@/data/project-overview/formatters";
import { INSIGHT_ICONS } from "@/lib/insight-icons";
import { cn } from "@/lib/utils";

const SIZES = {
  /** Insight cards and Workflow Signals totals: 28px. */
  sm: { tile: "size-7", icon: "size-3.5" },
  /** Landing hero: 32px. */
  md: { tile: "size-8", icon: "size-4" },
} as const;

/**
 * An Insight type's icon in a small brand-50 tile (ticket 21), the same on
 * the landing page and in the app. Decorative: the type's name is beside it.
 */
export function InsightIconTile({
  type,
  size = "sm",
  className,
}: {
  type: InsightType;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const Icon = INSIGHT_ICONS[type];
  const { tile, icon } = SIZES[size];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100",
        tile,
        className
      )}
    >
      <Icon className={icon} strokeWidth={1.75} />
    </span>
  );
}
