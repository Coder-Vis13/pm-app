import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { screenAt, screenPath, type Screen } from "../../lib/app-route";
import type { NavTarget, OpenMenu, SidebarDialog } from "./types";
import { navTargetKey, toggleExpandedProject } from "./sidebar-utils";
import {
  closeDrawer as closeDrawerIn,
  INITIAL_SIDEBAR_VISIBILITY,
  isSidebarOpen,
  toggleSidebarOpen,
} from "./sidebar-visibility";
import { useSidebarMode } from "./useSidebarMode";

const home: Screen = { type: "home" };

// A delete can finish after Back or Forward has left the screen it started on,
// so ask the browser rather than the render that started it.
const screenNow = () => screenAt(window.location.pathname);

export function useSidebarState() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // The address is the only record of which screen is open.
  const selected: NavTarget = screenAt(pathname);

  const mode = useSidebarMode();
  const [visibility, setVisibility] = useState(INITIAL_SIDEBAR_VISIBILITY);
  // Crossing `md` closes the drawer, so it's never already open on the way back.
  const [lastMode, setLastMode] = useState(mode);
  if (mode !== lastMode) {
    setLastMode(mode);
    setVisibility(closeDrawerIn);
  }
  const isDrawer = mode === "drawer";
  const isOpen = isSidebarOpen(visibility, mode);
  const [expandedProjectIds, setExpandedProjectIds] = useState<Set<string>>(
    () => new Set("projectId" in selected ? [selected.projectId] : [])
  );
  const [openMenu, setOpenMenu] = useState<OpenMenu | null>(null);
  const [dialog, setDialog] = useState<SidebarDialog | null>(null);
  // Back and Forward change the screen without a click, so tidy up here too.
  const screenKey = navTargetKey(selected);
  const [lastScreenKey, setLastScreenKey] = useState(screenKey);
  if (screenKey !== lastScreenKey) {
    setLastScreenKey(screenKey);
    setVisibility(closeDrawerIn);
    setOpenMenu(null);
    // A dialog acts on the screen, and the Workspace, it was opened from.
    setDialog(null);
    if (selected.type === "section" && !expandedProjectIds.has(selected.projectId)) {
      setExpandedProjectIds(new Set(expandedProjectIds).add(selected.projectId));
    }
  }

  const closeMenu = useCallback(() => setOpenMenu(null), []);

  /** Also closes the "…" menu the dialog was opened from. */
  const openDialog = useCallback((next: SidebarDialog) => {
    setOpenMenu(null);
    setDialog(next);
  }, []);

  const closeDialog = useCallback(() => {
    setDialog(null);
  }, []);

  const toggleSidebar = useCallback(() => {
    setVisibility((prev) => toggleSidebarOpen(prev, mode));
  }, [mode]);

  const closeDrawer = useCallback(() => setVisibility(closeDrawerIn), []);

  /** `replace` for leaving a screen that Back shouldn't return to. */
  const selectNav = useCallback(
    (target: Screen, { replace = false }: { replace?: boolean } = {}) => {
      const to = screenPath(target);
      // Picking the open screen again must not add a history entry.
      navigate(to, { replace: replace || to === pathname });
      closeMenu();
      closeDrawer();
    },
    [navigate, pathname, closeMenu, closeDrawer]
  );

  const expandProject = useCallback((projectId: string) => {
    setExpandedProjectIds((prev) => {
      const next = new Set(prev);
      next.add(projectId);
      return next;
    });
  }, []);

  const toggleProjectExpanded = useCallback((projectId: string) => {
    setExpandedProjectIds((prev) => toggleExpandedProject(prev, projectId));
  }, []);

  const openProjectMenu = useCallback((projectId: string) => {
    setOpenMenu({ kind: "project", projectId });
  }, []);

  const openSectionMenu = useCallback(
    (projectId: string, sectionId: string) => {
      setOpenMenu({ kind: "section", projectId, sectionId });
    },
    []
  );

  /** Expands the Project in the sidebar and shows it. */
  const openProject = useCallback(
    (projectId: string) => {
      expandProject(projectId);
      selectNav({ type: "project", projectId });
    },
    [expandProject, selectNav]
  );

  const handleProjectCreated = useCallback(
    (projectId: string) => {
      openProject(projectId);
      closeDialog();
    },
    [openProject, closeDialog]
  );

  const handleProjectDeleted = useCallback((projectId: string) => {
    setExpandedProjectIds((prev) => {
      const next = new Set(prev);
      next.delete(projectId);
      return next;
    });
    const open = screenNow();
    if ("projectId" in open && open.projectId === projectId) {
      selectNav(home, { replace: true });
    }
    setOpenMenu(null);
    closeDialog();
  }, [selectNav, closeDialog]);

  const handleSectionDeleted = useCallback(
    (projectId: string, sectionId: string) => {
      const open = screenNow();
      if (open.type === "section" && open.sectionId === sectionId) {
        selectNav({ type: "project", projectId }, { replace: true });
      }
      setOpenMenu(null);
      closeDialog();
    },
    [selectNav, closeDialog]
  );

  return {
    isDrawer,
    isOpen,
    /** Open over the page, rather than docked beside it. */
    isDrawerOpen: isDrawer && isOpen,
    selected,
    expandedProjectIds,
    openMenu,
    dialog,
    setDialog: openDialog,
    closeDialog,
    closeMenu,
    toggleSidebar,
    closeDrawer,
    selectNav,
    expandProject,
    openProject,
    toggleProjectExpanded,
    openProjectMenu,
    openSectionMenu,
    handleProjectCreated,
    handleProjectDeleted,
    handleSectionDeleted,
  };
}

export type SidebarState = ReturnType<typeof useSidebarState>;
