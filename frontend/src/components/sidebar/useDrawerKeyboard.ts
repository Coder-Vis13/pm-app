import { useEffect, useRef, type RefObject } from "react";

interface DrawerKeyboardOptions {
  isDrawer: boolean;
  isDrawerOpen: boolean;
  /** A dialog on top of the drawer handles Escape itself. */
  hasDialog: boolean;
  onClose: () => void;
  drawerRef: RefObject<HTMLElement | null>;
  collapseButtonRef: RefObject<HTMLButtonElement | null>;
  openButtonRef: RefObject<HTMLButtonElement | null>;
}

/**
 * Keyboard behaviour of the sidebar drawer: Escape closes it, focus moves into
 * it on open and back to the Open sidebar button on close. Does nothing while
 * the sidebar is docked.
 */
export function useDrawerKeyboard({
  isDrawer,
  isDrawerOpen,
  hasDialog,
  onClose,
  drawerRef,
  collapseButtonRef,
  openButtonRef,
}: DrawerKeyboardOptions) {
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (isDrawerOpen) {
      collapseButtonRef.current?.focus();
    } else if (wasOpenRef.current && isDrawer) {
      openButtonRef.current?.focus();
    }
    wasOpenRef.current = isDrawerOpen;
  }, [isDrawerOpen, isDrawer, collapseButtonRef, openButtonRef]);

  useEffect(() => {
    if (!isDrawerOpen || hasDialog) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // An open menu inside the drawer takes the first Escape.
      if (drawerRef.current?.querySelector('[role="menu"]')) return;
      onClose();
    };
    // Capture, so this runs while that menu is still open, whichever listener was added first.
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [isDrawerOpen, hasDialog, onClose, drawerRef]);
}
