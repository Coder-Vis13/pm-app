import { Button } from "@/components/ui/button";
import type { AddressState } from "@/lib/address-state";

interface AddressNoticeProps {
  state: AddressState;
  onGoHome: () => void;
  onRetry: () => void;
}

/** Shown in place of a page while, or because, its address can't be opened. */
export function AddressNotice({ state, onGoHome, onRetry }: AddressNoticeProps) {
  return (
    <div className="p-4 sm:p-8">
      <div className="mx-auto max-w-6xl">
        {state.status === "loading" ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="rounded-xl border border-neutral-200 bg-background px-6 py-8">
            <p role="alert" className="text-sm text-foreground">
              {state.status === "not-found"
                ? "This page doesn't exist, or you don't have access to it."
                : "Couldn't open this page. Please try again."}
            </p>
            <div className="mt-4 flex gap-2">
              {state.status === "error" && (
                <Button type="button" size="sm" onClick={onRetry}>
                  Try again
                </Button>
              )}
              <Button type="button" variant="outline" size="sm" onClick={onGoHome}>
                Go to Home
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
