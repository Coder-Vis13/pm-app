import type { ProjectOverviewViewModel } from "@/data/project-overview/formatters";
import { statusTone } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { MetricBar } from "./shared";

interface ProjectProgressProps {
  rows: ProjectOverviewViewModel["statusRows"];
}

export function ProjectProgress({ rows }: ProjectProgressProps) {
  return (
    <div className="space-y-4">
      {rows.map((row) => (
        <div
          key={row.status}
          className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-3 sm:grid-cols-[6.5rem_1fr_2.5rem]"
        >
          <span className="inline-flex items-center gap-2 text-sm text-neutral-600">
            <span
              aria-hidden
              className={cn(
                "size-1.5 shrink-0 rounded-full",
                statusTone(row.status).dot
              )}
            />
            {row.label}
          </span>
          {/* A chart: a softened brand fill, so five bars do not shout. */}
          <MetricBar value={row.barPercent} className="bg-brand-600/55" />
          <span className="text-right text-sm tabular-nums text-neutral-800">
            {row.count}
          </span>
        </div>
      ))}
    </div>
  );
}
