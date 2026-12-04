import { ProjectOverviewPage } from "@/components/project-overview/ProjectOverviewPage";

interface ProjectPageProps {
  projectId: string;
  workspaceId?: string | null;
  projectName?: string;
  projectDescription?: string | null;
  onSectionSelect?: (sectionId: string) => void;
}

export function ProjectPage({
  projectId,
  workspaceId,
  projectName,
  projectDescription,
  onSectionSelect,
}: ProjectPageProps) {
  return (
    <ProjectOverviewPage
      projectId={projectId}
      workspaceId={workspaceId}
      projectName={projectName}
      projectDescription={projectDescription}
      onSectionSelect={onSectionSelect}
    />
  );
}
