import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { resetDemoWorkspace } from "@/api/demo";
import { useSession } from "@/auth/useSession";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
import { SidebarConfirmDialog } from "@/components/sidebar/SidebarDialog";
import { getErrorMessage } from "@/components/sidebar/sidebar-errors";
import { SIGN_UP_PATH } from "@/lib/app-route";
import { END_DEMO_STATE } from "@/lib/leave-demo";

interface DemoBannerProps {
  /** Opens the reseeded Project the reset returned. */
  onReset: (projectId: string) => void;
}

/**
 * Slim banner shown above every `/app` page while the session is anonymous
 * (DM-15). Reset demo asks for confirmation before restoring the original
 * sample data (DM-16, spec §5.6). Create account ends the demo and opens
 * sign-up; the demo data isn't carried over.
 */
export function DemoBanner({ onReset }: DemoBannerProps) {
  const { isAnonymous } = useSession();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // The dialog's Escape handler calls this even while resetting.
  const handleCancel = () => {
    if (isResetting) return;
    setConfirmOpen(false);
    setResetError(null);
  };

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
      <div className="flex shrink-0 flex-col items-center justify-center gap-x-2 gap-y-0.5 border-b border-brand-100 bg-brand-50 px-4 py-1.5 text-xs text-brand-700 sm:flex-row">
        <span>
          Demo workspace · your changes are private
          <span className="max-sm:hidden"> ·</span>
        </span>
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className={INLINE_LINK_CLASS}
          >
            Reset demo
          </button>
          <span aria-hidden>·</span>
          {/* A button: a link opened in a new tab would lose the state that ends the demo. */}
          <button
            type="button"
            onClick={() => navigate(SIGN_UP_PATH, { state: END_DEMO_STATE })}
            className={INLINE_LINK_CLASS}
          >
            Create account
          </button>
        </span>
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
