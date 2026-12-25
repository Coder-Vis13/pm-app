import { useSyncExternalStore } from "react";
import type { SidebarMode } from "./sidebar-visibility";

/** Tailwind's `max-md`, so the script and the `max-md:` classes switch together. */
const DRAWER_QUERY = "(width < 48rem)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(DRAWER_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function getMode(): SidebarMode {
  return window.matchMedia(DRAWER_QUERY).matches ? "drawer" : "docked";
}

/** The sidebar's mode at the current window width. */
export function useSidebarMode(): SidebarMode {
  return useSyncExternalStore(subscribe, getMode);
}
