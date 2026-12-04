import { useCallback, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { resetDemoWorkspace } from "@/api/demo";
import { useSession } from "@/auth/useSession";
import { SidebarConfirmDialog } from "../sidebar/SidebarDialog";
import { getErrorMessage } from "../sidebar/sidebar-errors";

interface DemoBannerProps {
  /** Opens the Project the reset returned, or Home when there is none. */
  onReset: (projectId: string | null) => void;
}

/**
 * Slim banner shown above every `/app` page while the session is anonymous
 * (DM-15). Reset demo asks for confirmation before restoring the original
 * sample data (DM-16, spec §5.6).
 */
export function DemoBanner({ onReset }: DemoBannerProps) {
  const { isAnonymous } = useSession();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // The dialog's Escape handler calls this even while resetting.
  const handleCancel = useCallback(() => {
    if (isResetting) return;
    setConfirmOpen(false);
    setResetError(null);
  }, [isResetting]);

  const handleConfirm = async () => {
    setIsResetting(true);
    setResetError(null);
    try {
      const { projectId } = await resetDemoWorkspace();
      queryClient.clear();
      onReset(projectId);
      setConfirmOpen(false);
    } catch (error) {
      // The data is already purged, so pressing Reset again retries safely.
      setResetError(getErrorMessage(error));
    } finally {
      setIsResetting(false);
    }
  };

  if (!isAnonymous) return null;

  return (
    <>
      <div className="flex shrink-0 items-center justify-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-xs text-amber-900">
        <span>Demo workspace · your changes are private and deleted after 7 days ·</span>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="font-medium underline underline-offset-2 hover:text-amber-950"
        >
          Reset demo
        </button>
      </div>

      {confirmOpen && (
        <SidebarConfirmDialog
          title="Reset demo?"
          message="This deletes all your changes and restores the original sample data. This can't be undone. Your demo is still deleted 7 days after you started."
          confirmLabel="Reset"
          isSubmitting={isResetting}
          error={resetError}
          onConfirm={handleConfirm}
          onCancel={handleCancel}
        />
      )}
    </>
  );
}
