import { ProjectMark } from "@/components/project/ProjectMark";
import { Button } from "@/components/ui/button";
import type { ProjectOverviewViewModel } from "@/data/project-overview/formatters";

interface ProjectOverviewHeaderProps {
  data: Pick<
    ProjectOverviewViewModel,
    "projectId" | "workspaceName" | "projectName" | "description" | "updatedLabel"
  > & {
    /** Null while the Project Members are loading; the count is then hidden. */
    memberCount: number | null;
  };
  onEditTeam: () => void;
}

export function ProjectOverviewHeader({ data, onEditTeam }: ProjectOverviewHeaderProps) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <nav className="text-sm text-neutral-500">
          <span>{data.workspaceName}</span>
          <span className="mx-2 text-neutral-300">/</span>
          <span>Projects</span>
          <span className="mx-2 text-neutral-300">/</span>
          <span className="text-neutral-800">{data.projectName}</span>
        </nav>

      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <ProjectMark projectId={data.projectId} size="md" />
            <h1 className="text-2xl font-semibold tracking-tight text-foreground opacity-100">
              {data.projectName}
            </h1>
          </div>
          <p className="max-w-2xl text-sm leading-relaxed text-neutral-600">
            {data.description}
          </p>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-neutral-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Active
            </span>
            {data.memberCount !== null && (
              <>
                <span className="text-neutral-300">·</span>
                <span>
                  {data.memberCount}{" "}
                  {data.memberCount === 1 ? "member" : "members"}
                </span>
              </>
            )}
            {data.updatedLabel && (
              <>
                <span className="text-neutral-300">·</span>
                <span>{data.updatedLabel}</span>
              </>
            )}
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          className="shrink-0"
          onClick={onEditTeam}
        >
          Edit team
        </Button>
      </div>
    </div>
  );
}
