/** How the sidebar is shown: over the page below `md`, beside it from `md` up. */
export type SidebarMode = "drawer" | "docked";

/** Whether the sidebar is open in each mode. Kept apart, so using the drawer never changes the docked sidebar. */
export type SidebarVisibility = Record<SidebarMode, boolean>;

export const INITIAL_SIDEBAR_VISIBILITY: SidebarVisibility = {
  drawer: false,
  docked: true,
};

export function isSidebarOpen(visibility: SidebarVisibility, mode: SidebarMode): boolean {
  return visibility[mode];
}

export function toggleSidebarOpen(visibility: SidebarVisibility, mode: SidebarMode): SidebarVisibility {
  return { ...visibility, [mode]: !visibility[mode] };
}

/** Closes the drawer; the docked sidebar is unaffected. */
export function closeDrawer(visibility: SidebarVisibility): SidebarVisibility {
  return { ...visibility, drawer: false };
}
