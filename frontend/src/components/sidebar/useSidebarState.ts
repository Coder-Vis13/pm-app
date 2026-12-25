import { useCallback, useState } from "react";
import type { NavTarget, OpenMenu, SidebarDialog } from "./types";
import { toggleExpandedProject } from "./sidebar-utils";
import {
  closeDrawer as closeDrawerIn,
  INITIAL_SIDEBAR_VISIBILITY,
  isSidebarOpen,
  toggleSidebarOpen,
} from "./sidebar-visibility";
import { useSidebarMode } from "./useSidebarMode";

const defaultNav: NavTarget = { type: "home" };

/** `initialProjectId`, if given, is selected and expanded on first render only. */
export function useSidebarState(initialProjectId?: string) {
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
  const [selected, setSelected] = useState<NavTarget>(() =>
    initialProjectId ? { type: "project", projectId: initialProjectId } : defaultNav
  );
  const [expandedProjectIds, setExpandedProjectIds] = useState<Set<string>>(
    () => new Set(initialProjectId ? [initialProjectId] : [])
  );
  const [openMenu, setOpenMenu] = useState<OpenMenu | null>(null);
  const [dialog, setDialog] = useState<SidebarDialog | null>(null);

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

  const selectNav = useCallback(
    (target: NavTarget) => {
      setSelected(target);
      closeMenu();
      closeDrawer();
    },
    [closeMenu, closeDrawer]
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
    setSelected((prev) => {
      if (prev.type === "project" && prev.projectId === projectId) {
        return defaultNav;
      }
      if (prev.type === "section" && prev.projectId === projectId) {
        return defaultNav;
      }
      return prev;
    });
    setOpenMenu(null);
    closeDialog();
  }, [closeDialog]);

  const handleSectionDeleted = useCallback(
    (projectId: string, sectionId: string) => {
      setSelected((prev) => {
        if (
          prev.type === "section" &&
          prev.projectId === projectId &&
          prev.sectionId === sectionId
        ) {
          return { type: "project", projectId };
        }
        return prev;
      });
      setOpenMenu(null);
      closeDialog();
    },
    [closeDialog]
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
