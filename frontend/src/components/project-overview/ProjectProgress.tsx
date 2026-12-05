import type { ProjectOverviewViewModel } from "@/data/project-overview/formatters";
import { ToneDot } from "@/components/task/ToneBadges";
import { statusTone } from "@/lib/tones";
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
            <ToneDot tone={statusTone(row.status)} />
            {row.label}
          </span>
          {/* Each bar takes its Status's colour, matching its dot (ticket 21). */}
          <MetricBar
            value={row.barPercent}
            className={statusTone(row.status).dot}
          />
          <span className="text-right text-sm tabular-nums text-neutral-800">
            {row.count}
          </span>
        </div>
      ))}
    </div>
  );
}
