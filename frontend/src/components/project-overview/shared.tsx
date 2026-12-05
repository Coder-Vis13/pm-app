import type { ReactNode } from "react";
import { progressFillClassName } from "@/components/ui/progress";
import type { InsightType } from "@/data/project-overview/formatters";
import { INSIGHT_ICONS } from "@/lib/insight-icons";
import { cn } from "@/lib/utils";

interface SectionLabelProps {
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function SectionLabel({
  children,
  className,
  action,
}: SectionLabelProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 text-sm font-semibold text-foreground",
        className
      )}
    >
      {children}

      {action}
    </div>
  );
}

/** An Insight type's icon in a small brand-50 tile, as on the landing page. */
export function InsightIconTile({ type }: { type: InsightType }) {
  const Icon = INSIGHT_ICONS[type];
  return (
    <span
      aria-hidden
      className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-brand-100"
    >
      <Icon className="size-3.5" strokeWidth={1.75} />
    </span>
  );
}

interface MetricBarProps {
  value: number;
  className?: string;
  trackClassName?: string;
}

export function MetricBar({
  value,
  className,
  trackClassName,
}: MetricBarProps) {
  const clamped = Math.min(100, Math.max(0, value));

  return (
    <div
      className={cn(
        "h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100",
        trackClassName
      )}
    >
      <div
        className={cn(progressFillClassName, "rounded-full", className)}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}