type TaskDialog = { querySelector: (selector: string) => unknown } | null;

// A dropdown inside the dialog takes the Escape or outside click that closes it.
function hasOpenDropdown(taskDialog: TaskDialog) {
  return !!taskDialog?.querySelector('[aria-expanded="true"]');
}

/**
 * Calls `onClose` on Escape, unless a dropdown inside the dialog is open: that
 * key press is the dropdown's. Returns the function that stops listening.
 */
export function listenForEscape(
  target: EventTarget,
  taskDialog: TaskDialog,
  onClose: () => void
): () => void {
  const handleKeyDown = (event: Event) => {
    const { key, repeat, isComposing, keyCode } = event as KeyboardEvent;
    // A held key repeats after its first press has closed a dropdown.
    if (key !== "Escape" || repeat) return;
    // Cancels IME composition. Safari ends it first and only reports 229.
    if (isComposing || keyCode === 229) return;
    if (hasOpenDropdown(taskDialog)) return;
    onClose();
  };
  // Capture, so this runs while the dropdown is still open.
  target.addEventListener("keydown", handleKeyDown, true);
  return () => target.removeEventListener("keydown", handleKeyDown, true);
}

type BackdropEvent = { target: EventTarget; currentTarget: EventTarget };

/**
 * Tells a click on the dimmed background from one that only ends there: the
 * press must start and end on it too, so dragging out of or into the window
 * doesn't close it.
 */
export function createBackdropPress() {
  let startedOnBackdrop = false;
  let endedOnBackdrop = false;
  return {
    start(event: BackdropEvent, taskDialog: TaskDialog) {
      startedOnBackdrop =
        event.target === event.currentTarget && !hasOpenDropdown(taskDialog);
      endedOnBackdrop = false;
    },
    end(event: BackdropEvent) {
      endedOnBackdrop = event.target === event.currentTarget;
    },
    isClick(event: BackdropEvent) {
      return (
        startedOnBackdrop &&
        endedOnBackdrop &&
        event.target === event.currentTarget
      );
    },
  };
}
