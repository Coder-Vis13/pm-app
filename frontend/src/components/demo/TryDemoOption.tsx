import { Loader2 } from "lucide-react";

import { AuthError } from "@/components/auth/AuthError";
import type { useAuthActions } from "@/components/auth/useAuthActions";
import { INLINE_LINK_CLASS } from "@/components/link-styles";
import { DEMO_START_ERROR_MESSAGE, demoStartLabel } from "@/lib/demo-start";
import { cn } from "@/lib/utils";

/** The secondary "or try the demo" option under the auth forms. */
export function TryDemoOption({
  demo,
  disabled,
}: {
  demo: ReturnType<typeof useAuthActions>["demo"];
  /** True while the page's own form is being submitted. */
  disabled: boolean;
}) {
  return (
    <div className="mt-3 flex flex-col items-center gap-2 text-sm">
      {demo.status === "error" && <AuthError>{DEMO_START_ERROR_MESSAGE}</AuthError>}
      <button
        type="button"
        onClick={() => void demo.start()}
        disabled={disabled || demo.isStarting}
        className={cn(INLINE_LINK_CLASS, "inline-flex items-center gap-1.5 disabled:opacity-60")}
      >
        {demo.isStarting && <Loader2 className="size-4 animate-spin" aria-hidden />}
        {demoStartLabel(demo.status, "or try the demo")}
      </button>
    </div>
  );
}
