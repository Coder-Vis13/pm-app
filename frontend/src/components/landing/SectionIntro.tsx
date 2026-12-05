import type { ReactNode } from "react";

/**
 * A landing-page section's centred eyebrow, heading and lead (ticket 16).
 * `id` goes on the heading, for the section's `aria-labelledby`.
 */
export function SectionIntro({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div data-reveal className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-medium text-brand-600">{eyebrow}</p>
      <h2
        id={id}
        className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-balance sm:text-4xl"
      >
        {title}
      </h2>
      <p className="mt-4 text-pretty text-neutral-600">{children}</p>
    </div>
  );
}
