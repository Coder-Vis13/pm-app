import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** An error announced on an auth page. */
export function AuthError({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p role="alert" className={cn("text-sm text-destructive", className)}>
      {children}
    </p>
  );
}
