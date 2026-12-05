import { useEffect, useRef } from "react";

import { observeReveals } from "@/lib/reveal";

/**
 * Reveals every `[data-reveal]` element inside the returned ref as it
 * scrolls into view. The CSS in index.css hides them only when motion is
 * allowed, so with reduced motion they are visible from the start.
 */
export function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    return observeReveals(root.querySelectorAll<HTMLElement>("[data-reveal]"), {
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      IntersectionObserver: window.IntersectionObserver,
    });
  }, []);

  return ref;
}
