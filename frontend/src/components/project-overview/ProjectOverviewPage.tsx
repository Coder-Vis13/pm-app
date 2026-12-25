import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Separator } from "@/components/ui/separator";
import {
  buildProjectOverviewViewModel,
  type ProjectOverviewViewModel,
} from "@/data/project-overview/formatters";
import {
  countFocusInsights,
  fetchProjectOverviewCore,
  fetchProjectOverviewInsights,
  fetchProjectOverviewWorkflowTotals,
  type ProjectOverviewCoreData,
  type ProjectOverviewRawData,
  type WorkflowTotals,
} from "@/data/project-overview/mockData";
import { getWorkspaces } from "@/api/workspace";
import { getProjectMembers } from "@/api/user";
import { useSession } from "@/auth/useSession";
import { ApiError } from "@/lib/api-client";
import { queryKeys } from "@/lib/query-keys";
import { ProjectHealth } from "./ProjectHealth";
import { ProjectInsights } from "./ProjectInsights";
import { ProjectMembersDialog } from "./ProjectMembersDialog";
import { ProjectOverviewHeader } from "./ProjectOverviewHeader";
import { ProjectProgress } from "./ProjectProgress";
import { SectionProgress } from "./SectionProgress";
import { SectionLabel } from "./shared";
import { WorkflowSignals } from "./WorkflowSignals";
import { TaskDetailDialog } from "@/components/task-detail-dialog/TaskDetailDialog";
import { useTaskDetailDialog } from "@/components/task-detail-dialog/useTaskDetailDialog";

interface ProjectOverviewPageProps {
  projectId: string;
  workspaceId?: string | null;
  projectName?: string;
  projectDescription?: string | null;
  onSectionSelect?: (sectionId: string) => void;
}

function getLoadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Failed to load project overview";
}

const EMPTY_WORKFLOW_TOTALS: WorkflowTotals = {
  totalIdleHours: 0,
  handoffCount: 0,
};

const EMPTY_PROJECT_META: ProjectOverviewRawData["projectMeta"] = {
  workspaceName: "",
  name: "",
  description: "",
  memberCount: 0,
  taskLabels: {},
  userLabels: {},
};

// Combine the separately loaded parts for the existing view model.
function buildRawData(
  core: ProjectOverviewCoreData,
  insights: ProjectOverviewRawData["insights"],
  workflowTotals: WorkflowTotals
): ProjectOverviewRawData {
  return {
    ...core,
    insights,
    workflowMetrics: {
      ...workflowTotals,
      focusMemberCount: countFocusInsights(insights),
    },
    projectMeta: EMPTY_PROJECT_META,
  };
}

export function ProjectOverviewPage({
  projectId,
  workspaceId,
  projectName,
  projectDescription,
  onSectionSelect,
}: ProjectOverviewPageProps) {
  const { openTask, dialogKey, dialogProps } = useTaskDetailDialog();
  const [teamDialogOpen, setTeamDialogOpen] = useState(false);
  const { session } = useSession();
  const currentUserId = session?.user.id ?? null;

  const {
    data: coreData,
    isPending: corePending,
    error: coreError,
  } = useQuery({
    queryKey: queryKeys.projectOverviewCore(projectId),
    queryFn: () => fetchProjectOverviewCore(projectId),
  });

  // These load alongside the overview, and each shows when it is ready.
  const insightsQuery = useQuery({
    queryKey: queryKeys.projectOverviewInsights(projectId),
    queryFn: () => fetchProjectOverviewInsights(projectId),
  });

  const workflowTotalsQuery = useQuery({
    queryKey: queryKeys.projectOverviewWorkflowTotals(projectId),
    queryFn: () => fetchProjectOverviewWorkflowTotals(projectId),
  });

  // Same key as Home and the sidebar, so this is served from cache.
  const workspacesQuery = useQuery({
    queryKey: queryKeys.workspaces(),
    queryFn: getWorkspaces,
  });

  const membersQuery = useQuery({
    queryKey: queryKeys.projectMembers(projectId),
    queryFn: () => getProjectMembers(projectId),
  });

  const loading = corePending;
  const error = coreError ? getLoadErrorMessage(coreError) : null;
  const insightsData = insightsQuery.data;
  const workflowTotals = workflowTotalsQuery.data;
  const insightsError = insightsQuery.error
    ? getLoadErrorMessage(insightsQuery.error)
    : null;
  // Workflow Signals also count the Members with a Focus Insight.
  const signalsUnavailable =
    insightsQuery.isError || workflowTotalsQuery.isError;
  const signalsLoading =
    insightsQuery.isPending || workflowTotalsQuery.isPending;

  const data = useMemo((): ProjectOverviewViewModel | null => {
    if (!coreData) {
      return null;
    }

    return buildProjectOverviewViewModel(
      buildRawData(
        coreData,
        insightsData ?? [],
        workflowTotals ?? EMPTY_WORKFLOW_TOTALS
      ),
      currentUserId
    );
  }, [coreData, insightsData, workflowTotals, currentUserId]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-sm text-neutral-500">Loading project overview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  const workspaceName = workspacesQuery.data?.find(
    (workspace) => workspace.id === workspaceId
  )?.name;
  const headerData = {
    ...data,
    workspaceName: workspaceName ?? data.workspaceName,
    projectName: projectName ?? data.projectName,
    description: projectDescription ?? data.description,
    memberCount: membersQuery.data?.length ?? null,
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="space-y-10">
        <ProjectOverviewHeader
          data={headerData}
          onEditTeam={() => setTeamDialogOpen(true)}
        />

        {/* The card carries its own "Project health" heading. */}
        <section>
          <ProjectHealth health={data.health} />
        </section>

        <Separator className="bg-neutral-100" />

        <section className="space-y-4">
          <SectionLabel>Project progress</SectionLabel>
          <ProjectProgress rows={data.statusRows} />
        </section>

        <Separator className="bg-neutral-100" />

        <section className="space-y-4">
          <SectionLabel>Section progress</SectionLabel>
          <SectionProgress
            sections={data.sections}
            onSectionSelect={onSectionSelect}
          />
        </section>

        <Separator className="bg-neutral-100" />

        <section>
          {insightsQuery.isPending ? (
            <p className="text-sm text-neutral-500">
              Loading Insights...
            </p>
          ) : insightsError ? (
            <p className="text-sm text-red-600">{insightsError}</p>
          ) : (
            <ProjectInsights
              cards={data.insights}
              totalCount={data.insightTotal}
              onTaskSelect={openTask}
            />
          )}
        </section>

        <Separator className="bg-neutral-100" />

        <section className="space-y-4">
          <SectionLabel>Workflow signals</SectionLabel>
          {signalsUnavailable ? (
            <p className="text-sm text-red-600">
              Workflow signals are unavailable.
            </p>
          ) : signalsLoading ? (
            <p className="text-sm text-neutral-500">
              Loading workflow signals...
            </p>
          ) : (
            <WorkflowSignals signals={data.workflowSignals} />
          )}
        </section>
      </div>

      <TaskDetailDialog
        key={dialogKey}
        {...dialogProps}
      />

      <ProjectMembersDialog
        open={teamDialogOpen}
        onOpenChange={setTeamDialogOpen}
        projectId={projectId}
        workspaceId={workspaceId}
      />
    </div>
  );
}
