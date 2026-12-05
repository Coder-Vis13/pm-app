import { useCallback, useState } from "react";

/**
 * Owns which task the TaskDetailDialog shows. Spread `dialogProps` onto the
 * dialog and pass `dialogKey` as its `key`: the key bumps on every open so the
 * dialog remounts with fresh state, but not on close, so the close animation
 * still plays.
 */
export function useTaskDetailDialog() {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [openCount, setOpenCount] = useState(0);

  const openTask = useCallback((taskId: string) => {
    setSelectedTaskId(taskId);
    setOpenCount((count) => count + 1);
  }, []);

  const closeTask = useCallback(() => setSelectedTaskId(null), []);

  return {
    selectedTaskId,
    openTask,
    closeTask,
    dialogKey: openCount,
    dialogProps: {
      taskId: selectedTaskId,
      open: selectedTaskId !== null,
      onClose: closeTask,
    },
  };
}
