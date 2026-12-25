import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createProject as apiCreateProject,
  deleteProject as apiDeleteProject,
  getProject as apiGetProject,
  getProjects as apiGetProjects,
  updateProject as apiUpdateProject,
} from "../../api/project";
import {
  createSection as apiCreateSection,
  deleteSection as apiDeleteSection,
  getSections as apiGetSections,
  updateSection as apiUpdateSection,
} from "../../api/section";
import { getWorkspaces } from "../../api/workspace";
import { useSession } from "../../auth/useSession";
import {
  browserStorage,
  recallWorkspace,
  rememberWorkspace,
  workspaceForAddress,
} from "../../lib/current-workspace";
import { addressState, isMissingError, type Listing } from "../../lib/address-state";
import { queryKeys } from "../../lib/query-keys";
import { EMPTY_ARRAY } from "../../lib/utils";
import { canCreateProject } from "../../lib/workspace-roles";
import type { Project, Section } from "../../types/database";
import type { NavTarget, ProjectWithSections } from "./types";
import { getErrorMessage } from "./sidebar-errors";
import { toProjectWithSections } from "./sidebar-utils";

const toListing = (query: {
  data?: { id: string }[];
  isFetching: boolean;
  error: unknown;
}): Listing => ({
  ids: query.data?.map((item) => item.id),
  isFetching: query.isFetching,
  error: query.error,
});

interface UseSidebarDataOptions {
  /** What the address names. */
  screen: NavTarget;
  onProjectCreated?: (projectId: string) => void;
  onProjectDeleted?: (projectId: string) => void;
  onSectionDeleted?: (projectId: string, sectionId: string) => void;
}

export function useSidebarData({
  screen,
  onProjectCreated,
  onProjectDeleted,
  onSectionDeleted,
}: UseSidebarDataOptions) {
  const queryClient = useQueryClient();
  const { session } = useSession();
  const [isMutating, setIsMutating] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const isMutatingRef = useRef(false);

  const workspacesQuery = useQuery({
    queryKey: queryKeys.workspaces(),
    queryFn: getWorkspaces,
  });

  const userId = session?.user.id ?? null;
  const [pickedWorkspace, setPickedWorkspace] = useState<{ userId: string; id: string } | null>(null);
  const rememberedId =
    pickedWorkspace && pickedWorkspace.userId === userId
      ? pickedWorkspace.id
      : userId
        ? recallWorkspace(browserStorage(), userId)
        : null;
  const projectId = "projectId" in screen ? screen.projectId : null;
  const sectionId = screen.type === "section" ? screen.sectionId : null;

  // Which Workspace the addressed Project is in; it may not be the current one.
  const lookupQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ""),
    queryFn: () => apiGetProject(projectId!),
    enabled: Boolean(projectId),
    // Already listed when opened from within the app, so no request then.
    initialData: () =>
      queryClient
        .getQueriesData<Project[]>({ queryKey: ["projects"] })
        .flatMap(([, list]) => list ?? [])
        .find((project) => project.id === projectId),
    retry: (failures, error) => !isMissingError(error) && failures < 2,
  });
  const addressedWorkspaceId = projectId ? lookupQuery.data?.workspace_id : null;

  const workspace = useMemo(
    () =>
      workspaceForAddress(workspacesQuery.data, userId, rememberedId, addressedWorkspaceId),
    [workspacesQuery.data, userId, rememberedId, addressedWorkspaceId]
  );

  // Arriving at a Project's address also makes its Workspace the remembered one.
  // Only on arrival: switching Workspace must not be undone while the old address
  // is still on screen.
  const isMember = workspacesQuery.data?.some((item) => item.id === addressedWorkspaceId);
  const arrival = isMember ? `${projectId}:${addressedWorkspaceId}` : null;
  const [lastArrival, setLastArrival] = useState<string | null>(null);
  if (arrival !== lastArrival) {
    setLastArrival(arrival);
    if (arrival && userId) setPickedWorkspace({ userId, id: addressedWorkspaceId! });
  }
  useEffect(() => {
    if (pickedWorkspace) {
      rememberWorkspace(browserStorage(), pickedWorkspace.userId, pickedWorkspace.id);
    }
  }, [pickedWorkspace]);

  // A cached list may predate what the address names (added elsewhere), so
  // refetch before calling it missing.
  useEffect(() => {
    if (!projectId) return;
    const lists = queryClient
      .getQueriesData<Project[]>({ queryKey: ["projects"] })
      .flatMap(([, list]) => (list ? [list] : []));
    const listed = lists.some((list) => list.some((project) => project.id === projectId));
    if (lists.length > 0 && !listed) {
      void queryClient.invalidateQueries({ queryKey: ["projects"] });
    }
    const sections = queryClient.getQueryData<Section[]>(queryKeys.sections(projectId));
    if (sectionId && sections && !sections.some((section) => section.id === sectionId)) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sections(projectId) });
    }
  }, [projectId, sectionId, queryClient]);

  const switchWorkspace = useCallback(
    (id: string) => {
      if (!userId) return;
      rememberWorkspace(browserStorage(), userId, id);
      setPickedWorkspace({ userId, id });
    },
    [userId]
  );
  const workspaceId = workspace?.id ?? null;

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects(workspaceId ?? ""),
    queryFn: () => apiGetProjects(workspaceId!),
    enabled: Boolean(workspaceId),
  });

  const projectList = projectsQuery.data ?? EMPTY_ARRAY;

  const sectionQueries = useQueries({
    queries: projectList.map((project) => ({
      queryKey: queryKeys.sections(project.id),
      queryFn: () => apiGetSections(project.id),
    })),
  });

  const projects = useMemo((): ProjectWithSections[] => {
    return projectList.map((project, index) =>
      toProjectWithSections(project, sectionQueries[index]?.data ?? [])
    );
  }, [projectList, sectionQueries]);

  const isLoading =
    workspacesQuery.isPending ||
    (Boolean(workspaceId) && projectsQuery.isPending) ||
    (projectList.length > 0 &&
      sectionQueries.some((query) => query.isPending));

  const sectionQuery = sectionQueries[projectList.findIndex((item) => item.id === projectId)];
  const address = addressState(screen, {
    workspaces: toListing(workspacesQuery),
    lookup: {
      workspaceId: lookupQuery.data?.workspace_id,
      error: lookupQuery.error,
    },
    projects: toListing(projectsQuery),
    sections: sectionQuery
      ? toListing(sectionQuery)
      : { ids: undefined, isFetching: true, error: null },
  });

  const loadError = useMemo(() => {
    if (workspacesQuery.error) {
      return getErrorMessage(workspacesQuery.error);
    }

    if (
      workspacesQuery.isSuccess &&
      workspacesQuery.data.length === 0
    ) {
      return "No workspace found for your account";
    }

    if (projectsQuery.error) {
      return getErrorMessage(projectsQuery.error);
    }

    const sectionError = sectionQueries.find((query) => query.error)?.error;
    if (sectionError) {
      return getErrorMessage(sectionError);
    }

    return null;
  }, [
    workspacesQuery.data,
    workspacesQuery.error,
    workspacesQuery.isSuccess,
    projectsQuery.error,
    sectionQueries,
  ]);

  const clearMutationError = useCallback(() => {
    setMutationError(null);
  }, []);

  const loadSidebarData = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: queryKeys.workspaces(),
    });
    await queryClient.invalidateQueries({ queryKey: ["project"] });
    await queryClient.invalidateQueries({ queryKey: ["projects"] });
    await queryClient.invalidateQueries({ queryKey: ["sections"] });
  }, [queryClient]);

  const runMutation = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      if (isMutatingRef.current) return false;

      isMutatingRef.current = true;
      setIsMutating(true);
      setMutationError(null);

      try {
        await action();
        return true;
      } catch (error) {
        setMutationError(getErrorMessage(error));
        return false;
      } finally {
        isMutatingRef.current = false;
        setIsMutating(false);
      }
    },
    []
  );

  const createProject = useCallback(
    async (name: string): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      if (!workspaceId) {
        setMutationError("Workspace is not loaded. Please refresh and try again.");
        return false;
      }

      return runMutation(async () => {
        const project = await apiCreateProject(trimmed, workspaceId);
        await queryClient.invalidateQueries({
          queryKey: queryKeys.projects(workspaceId),
        });
        onProjectCreated?.(project.id);
      });
    },
    [workspaceId, runMutation, onProjectCreated, queryClient]
  );

  const addSection = useCallback(
    async (projectId: string, name: string): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      return runMutation(async () => {
        await apiCreateSection(projectId, trimmed);
        await queryClient.invalidateQueries({
          queryKey: queryKeys.sections(projectId),
        });
      });
    },
    [runMutation, queryClient]
  );

  const renameProject = useCallback(
    async (projectId: string, name: string): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      return runMutation(async () => {
        await apiUpdateProject(projectId, { name: trimmed });
        if (workspaceId) {
          await queryClient.invalidateQueries({
            queryKey: queryKeys.projects(workspaceId),
          });
        }
      });
    },
    [runMutation, queryClient, workspaceId]
  );

  const renameSection = useCallback(
    async (
      projectId: string,
      sectionId: string,
      name: string
    ): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;

      return runMutation(async () => {
        await apiUpdateSection(projectId, sectionId, {
          name: trimmed,
        });
        await queryClient.invalidateQueries({
          queryKey: queryKeys.sections(projectId),
        });
      });
    },
    [runMutation, queryClient]
  );

  const deleteProject = useCallback(
    async (projectId: string): Promise<boolean> => {
      return runMutation(async () => {
        await apiDeleteProject(projectId);
        if (workspaceId) {
          await queryClient.invalidateQueries({
            queryKey: queryKeys.projects(workspaceId),
          });
        }
        onProjectDeleted?.(projectId);
      });
    },
    [runMutation, queryClient, workspaceId, onProjectDeleted]
  );

  const deleteSection = useCallback(
    async (projectId: string, sectionId: string): Promise<boolean> => {
      return runMutation(async () => {
        await apiDeleteSection(projectId, sectionId);
        await queryClient.invalidateQueries({
          queryKey: queryKeys.sections(projectId),
        });
        onSectionDeleted?.(projectId, sectionId);
      });
    },
    [runMutation, queryClient, onSectionDeleted]
  );

  return {
    projects,
    isLoading,
    loadError,
    isMutating,
    mutationError,
    clearMutationError,
    loadSidebarData,
    /** The current Workspace; undefined while it loads. */
    workspace,
    workspaces: workspacesQuery.data ?? EMPTY_ARRAY,
    switchWorkspace,
    /** Whether what the address names can be shown. */
    address,
    canCreateProject: canCreateProject(workspace?.role),
    createProject,
    addSection,
    renameProject,
    renameSection,
    deleteProject,
    deleteSection,
  };
}

export type SidebarData = ReturnType<typeof useSidebarData>;
