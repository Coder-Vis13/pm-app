import { useCallback, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { getProject } from "../../api/project";
import { isMissingError } from "../../lib/address-state";
import {
  browserStorage,
  recallWorkspace,
  rememberWorkspace,
  workspaceForAddress,
} from "../../lib/current-workspace";
import { queryKeys } from "../../lib/query-keys";
import type { Project, Section, WorkspaceWithRole } from "../../types/database";
import type { NavTarget } from "./types";

/** The Projects in every cached list, or undefined if no list has been fetched. */
function cachedProjects(queryClient: QueryClient): Project[] | undefined {
  const lists = queryClient
    .getQueriesData<Project[]>({ queryKey: queryKeys.allProjects() })
    .flatMap(([, list]) => (list ? [list] : []));
  return lists.length > 0 ? lists.flat() : undefined;
}

/**
 * The current Workspace: the addressed Project's if the address names one,
 * else the one last picked. `lookup` says what was learnt about that Project.
 */
export function useAddressedWorkspace(
  screen: NavTarget,
  workspaces: WorkspaceWithRole[] | undefined,
  userId: string | null
) {
  const queryClient = useQueryClient();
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
    queryFn: () => getProject(projectId!),
    enabled: Boolean(projectId),
    // Already listed when opened from within the app, so no request then.
    initialData: () => cachedProjects(queryClient)?.find((project) => project.id === projectId),
    retry: (failures, error) => !isMissingError(error) && failures < 2,
  });
  const addressedWorkspaceId = projectId ? lookupQuery.data?.workspace_id : null;

  const workspace = useMemo(
    () => workspaceForAddress(workspaces, userId, rememberedId, addressedWorkspaceId),
    [workspaces, userId, rememberedId, addressedWorkspaceId]
  );

  // Arriving at a Project's address also makes its Workspace the remembered one.
  // Only on arrival: switching Workspace must not be undone while the old address
  // is still on screen.
  const isMember = workspaces?.some((item) => item.id === addressedWorkspaceId);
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
    const listed = cachedProjects(queryClient);
    if (listed && !listed.some((project) => project.id === projectId)) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.allProjects() });
    }
    const sections = queryClient.getQueryData<Section[]>(queryKeys.sections(projectId));
    if (sectionId && sections && !sections.some((section) => section.id === sectionId)) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.sections(projectId) });
    }
  }, [projectId, sectionId, queryClient]);

  const switchWorkspace = useCallback(
    (id: string) => {
      if (userId) setPickedWorkspace({ userId, id });
    },
    [userId]
  );

  return {
    workspace,
    switchWorkspace,
    lookup: { workspaceId: lookupQuery.data?.workspace_id, error: lookupQuery.error },
  };
}
