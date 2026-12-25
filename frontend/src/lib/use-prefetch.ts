import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { prefetchHandlers, type PrefetchTarget } from "@/lib/hover-prefetch";

/** Spread `prefetch(target)` onto the element that opens `target`. */
export function usePrefetch() {
  const queryClient = useQueryClient();
  return useCallback(
    (target: PrefetchTarget) => prefetchHandlers(queryClient, target),
    [queryClient]
  );
}
