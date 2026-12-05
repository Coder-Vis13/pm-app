import { useEffect, useRef } from "react";

/**
 * Fades and slides the view in (ticket 17) whenever `viewKey` changes,
 * including Section -> Section, without remounting it: a remount would
 * lose the page's tab and sort state.
 *
 * `fill: "none"` leaves no transform behind once it ends; a transformed
 * ancestor would trap `position: fixed` descendants such as dialogs.
 */
export function useViewEntrance<T extends HTMLElement>(viewKey: string) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const animation = el.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration: 200, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "none" }
    );

    return () => animation.cancel();
  }, [viewKey]);

  return ref;
}
