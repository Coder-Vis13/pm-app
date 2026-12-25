import { useEffect, useRef, type RefObject } from "react";

interface DrawerKeyboardOptions {
  isDrawer: boolean;
  isOpen: boolean;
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
  isOpen,
  hasDialog,
  onClose,
  drawerRef,
  collapseButtonRef,
  openButtonRef,
}: DrawerKeyboardOptions) {
  const drawerOpen = isDrawer && isOpen;
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (drawerOpen) {
      collapseButtonRef.current?.focus();
    } else if (wasOpenRef.current && isDrawer) {
      openButtonRef.current?.focus();
    }
    wasOpenRef.current = drawerOpen;
  }, [drawerOpen, isDrawer, collapseButtonRef, openButtonRef]);

  useEffect(() => {
    if (!drawerOpen || hasDialog) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      // An open menu inside the drawer takes the first Escape.
      if (drawerRef.current?.querySelector('[role="menu"]')) return;
      onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen, hasDialog, onClose, drawerRef]);
}
