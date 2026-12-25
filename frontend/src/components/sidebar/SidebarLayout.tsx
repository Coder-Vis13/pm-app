import { useRef } from "react";
import { PanelLeft } from "lucide-react";
import { Sidebar } from "./Sidebar";
import { SidebarDialog, SidebarConfirmDialog } from "./SidebarDialog";
import { useSidebarState } from "./useSidebarState";
import { useSidebarData } from "./useSidebarData";
import { cn, navTargetKey } from "./sidebar-utils";
import { useViewEntrance } from "./useViewEntrance";
import { HomePage } from "../../pages/HomePage";
import { MyTasksPage } from "../../pages/MyTasksPage";
import { ProjectPage } from "../../pages/ProjectPage";
import { SectionPage } from "../../pages/SectionPage";
import { WorkspaceMembersPage } from "../../pages/WorkspaceMembersPage";
import { DemoBanner } from "../demo/DemoBanner";

interface SidebarLayoutProps {
  appName?: string;
  /** Project selected on first render instead of Home; later changes are ignored. */
  initialProjectId?: string;
}

export function SidebarLayout({ appName, initialProjectId }: SidebarLayoutProps) {
  const uiState = useSidebarState(initialProjectId);
  const data = useSidebarData({
    onProjectCreated: uiState.handleProjectCreated,
    onProjectDeleted: uiState.handleProjectDeleted,
    onSectionDeleted: uiState.handleSectionDeleted,
  });

  const {
    projects,
    isLoading,
    loadError,
    isMutating,
    mutationError,
    clearMutationError,
    loadSidebarData,
    workspace,
    workspaces,
    switchWorkspace,
    canCreateProject,
    createProject,
    addSection,
    renameProject,
    renameSection,
    deleteProject,
    deleteSection,
  } = data;

  const {
    isDrawer,
    isOpen,
    selected,
    dialog,
    setDialog,
    closeDialog,
    toggleSidebar,
    expandProject,
    openProject,
    selectNav,
  } = uiState;

  const drawerOpen = isDrawer && isOpen;
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const viewRef = useViewEntrance<HTMLDivElement>(navTargetKey(selected));

  const openDialog = (next: NonNullable<typeof dialog>) => {
    clearMutationError();
    setDialog(next);
  };

  const handleCancelDialog = () => {
    clearMutationError();
    closeDialog();
  };

  const renderMainContent = () => {
    switch (selected.type) {
      case "home":
  return (
    <HomePage
      workspace={workspace}
      onProjectSelect={(projectId) =>
        selectNav({
          type: "project",
          projectId,
        })
      }
      onMyTasksSelect={() =>
        selectNav({
          type: "my-tasks",
        })
      }
    />
  );
      case "my-tasks":
        return <MyTasksPage />;
      case "workspace-members":
        return <WorkspaceMembersPage
            workspace={workspace}
            onLeftWorkspace={() => selectNav({ type: "home" })}
          />;
      case "project": {
        const project = projects.find((item) => item.id === selected.projectId);
        return (
          <ProjectPage
            projectId={selected.projectId}
            workspaceId={project?.workspace_id}
            projectName={project?.name}
            projectDescription={project?.description}
            onSectionSelect={(sectionId) =>
              selectNav({
                type: "section",
                projectId: selected.projectId,
                sectionId,
              })
            }
          />
        );
      }
      case "section": {
        const project = projects.find((item) => item.id === selected.projectId);
        const section = project?.sections.find(
          (item) => item.id === selected.sectionId
        );
        return (
    <SectionPage
      projectId={selected.projectId}
      sectionId={selected.sectionId}
      sectionName={section?.name}
    />
  );
      }
      default:
  return (
    <HomePage
      workspace={workspace}
      onProjectSelect={(projectId) =>
        selectNav({
          type: "project",
          projectId,
        })
      }
      onMyTasksSelect={() =>
        selectNav({
          type: "my-tasks",
        })
      }
    />
  );
    }
  };

  const renderDialog = () => {
    if (!dialog) return null;

    const dialogProps = {
      isSubmitting: isMutating,
      error: mutationError,
      onCancel: handleCancelDialog,
    };

    switch (dialog.kind) {
      case "add-project":
        return (
          <SidebarDialog
            title="Create project"
            placeholder="Project name"
            confirmLabel="Create"
            {...dialogProps}
            onConfirm={async (name) => {
              await createProject(name);
            }}
          />
        );
      case "add-section":
        return (
          <SidebarDialog
            title="Add section"
            placeholder="Section name"
            confirmLabel="Add"
            {...dialogProps}
            onConfirm={async (name) => {
              const success = await addSection(dialog.projectId, name);
              if (success) {
                expandProject(dialog.projectId);
                closeDialog();
              }
            }}
          />
        );
      case "rename-project":
        return (
          <SidebarDialog
            title="Rename project"
            initialValue={dialog.currentName}
            {...dialogProps}
            onConfirm={async (name) => {
              const success = await renameProject(dialog.projectId, name);
              if (success) {
                closeDialog();
              }
            }}
          />
        );
      case "rename-section":
        return (
          <SidebarDialog
            title="Rename section"
            initialValue={dialog.currentName}
            {...dialogProps}
            onConfirm={async (name) => {
              const success = await renameSection(
                dialog.projectId,
                dialog.sectionId,
                name
              );
              if (success) {
                closeDialog();
              }
            }}
          />
        );
      case "delete-project":
        return (
          <SidebarConfirmDialog
            title="Delete project"
            message={`Are you sure you want to delete "${dialog.projectName}"? This action cannot be undone.`}
            {...dialogProps}
            onConfirm={async () => {
              await deleteProject(dialog.projectId);
            }}
          />
        );
      case "delete-section":
        return (
          <SidebarConfirmDialog
            title="Delete section"
            message={`Are you sure you want to delete "${dialog.sectionName}"? This action cannot be undone.`}
            {...dialogProps}
            onConfirm={async () => {
              await deleteSection(dialog.projectId, dialog.sectionId);
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white">
      {/* Everything behind the open drawer is inert, so Tab stays inside it. */}
      <div inert={drawerOpen} className="shrink-0">
        <DemoBanner onReset={openProject} />
      </div>

      <div className="flex min-h-0 flex-1">
        <Sidebar
          state={{
            ...uiState,
            setDialog: openDialog,
          }}
          openButtonRef={openButtonRef}
          projects={projects}
          workspaces={workspaces}
          currentWorkspaceId={workspace?.id}
          onSwitchWorkspace={(id) => {
            switchWorkspace(id);
            selectNav({ type: "home" });
          }}
          canCreateProject={canCreateProject}
          isLoading={isLoading}
          loadError={loadError}
          onRetryLoad={() => void loadSidebarData()}
          appName={appName}
        />

        <div inert={drawerOpen} className="flex min-w-0 flex-1 flex-col">
          {(isDrawer || !isOpen) && (
            <div className="flex shrink-0 items-center border-b border-neutral-100 px-4 py-3">
              <button
                ref={openButtonRef}
                type="button"
                aria-label="Open sidebar"
                onClick={toggleSidebar}
                className={cn(
                  "flex size-8 items-center justify-center rounded-md text-neutral-500",
                  "transition-colors hover:bg-neutral-100 hover:text-neutral-800"
                )}
              >
                <PanelLeft className="size-4" strokeWidth={1.75} />
              </button>
            </div>
          )}

          <main className="min-h-0 flex-1 overflow-auto">
            {/* Not keyed: moving between two Sections keeps the page mounted
                (and its tab and sort state); the entrance replays instead. */}
            <div ref={viewRef} className="header-blush min-h-full">
              {renderMainContent()}
            </div>
          </main>
        </div>
      </div>

      {renderDialog()}
    </div>
  );
}
