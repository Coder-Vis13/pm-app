import type { CSSProperties } from "react";

/**
 * Staggers a `.landing-enter` or `.landing-settle` entrance: index.css delays
 * its animation by `--delay`. Pass the result as the element's `style`.
 */
export function enterDelay(ms: number): CSSProperties {
  return { "--delay": `${ms}ms` } as CSSProperties;
}

/**
 * Staggers a `[data-reveal]` block: index.css delays its reveal transition
 * by `--reveal-delay`. Pass the result as the element's `style`.
 */
export function revealDelay(ms: number): CSSProperties {
  return { "--reveal-delay": `${ms}ms` } as CSSProperties;
}

/** The part of an element the reveal needs: its `data-*` attributes. */
export type RevealTarget = Pick<HTMLElement, "dataset">;

export interface RevealEnv {
  reducedMotion: boolean;
  /** Missing in very old browsers; then everything is shown at once. */
  IntersectionObserver?: typeof IntersectionObserver;
}

/**
 * Reveal-on-scroll for the landing page (ticket 16). Marks each target with
 * `data-revealed="true"` once it scrolls into view; CSS does the animating.
 * With reduced motion, or no IntersectionObserver, every target is revealed
 * at once. Returns a cleanup function.
 */
export function observeReveals(targets: Iterable<RevealTarget>, env: RevealEnv): () => void {
  const reveal = (el: RevealTarget) => {
    el.dataset.revealed = "true";
  };

  if (env.reducedMotion || !env.IntersectionObserver) {
    for (const el of targets) reveal(el);
    return () => {};
  }

  const observer = new env.IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal(entry.target as HTMLElement);
        observer.unobserve(entry.target);
      }
    },
    // Reveal a little before the block is fully in view, so it never
    // looks late.
    { rootMargin: "0px 0px -10% 0px", threshold: 0.15 },
  );
  for (const el of targets) observer.observe(el as HTMLElement);
  return () => observer.disconnect();
}
