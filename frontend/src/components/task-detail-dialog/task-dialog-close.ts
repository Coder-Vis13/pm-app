type TaskWindow = { querySelector: (selector: string) => unknown } | null;

// A dropdown inside the window takes the Escape or outside click that closes it.
function hasOpenDropdown(taskWindow: TaskWindow) {
  return !!taskWindow?.querySelector('[aria-expanded="true"]');
}

/**
 * Calls `onClose` on Escape, unless a dropdown inside the window is open: that
 * key press is the dropdown's. Returns the function that stops listening. */
export function listenForEscape(
  page: EventTarget,
  taskWindow: TaskWindow,
  onClose: () => void
): () => void {
  const handleKeyDown = (event: Event) => {
    if ((event as KeyboardEvent).key !== "Escape") return;
    if (hasOpenDropdown(taskWindow)) return;
    onClose();
  };
  // Capture, so this runs while the dropdown is still open.
  page.addEventListener("keydown", handleKeyDown, true);
  return () => page.removeEventListener("keydown", handleKeyDown, true);
}

type BackdropEvent = { target: EventTarget; currentTarget: EventTarget };

/**
 * Tells a click on the dimmed background from one that only ends there: the
 * press must start on it too, so dragging out of the window doesn't close it.
 */
export function createBackdropPress() {
  let startedOnBackdrop = false;
  return {
    start(event: BackdropEvent, taskWindow: TaskWindow) {
      startedOnBackdrop =
        event.target === event.currentTarget && !hasOpenDropdown(taskWindow);
    },
    isClick(event: BackdropEvent) {
      return startedOnBackdrop && event.target === event.currentTarget;
    },
  };
}
