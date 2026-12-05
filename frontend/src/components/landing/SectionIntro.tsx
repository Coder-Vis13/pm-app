import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * A landing-page section's centred eyebrow, heading and lead (ticket 16).
 * `id` goes on the heading, for the section's `aria-labelledby`.
 */
export function SectionIntro({
  id,
  eyebrow,
  title,
  className,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div data-reveal className={cn("mx-auto max-w-2xl text-center", className)}>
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
