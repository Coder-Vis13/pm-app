import type { ComponentProps, ReactNode } from "react";

import { useEndDemoOnArrival } from "@/components/auth/useEndDemoOnArrival";
import { LogoLink } from "@/components/brand/LogoLink";
import { TryDemoOption } from "@/components/demo/TryDemoOption";

/**
 * The shared frame of `/signup` and `/login`: logo, card, the footer line, then
 * "or try the demo". Arriving here also ends the demo for a Demo Visitor who
 * chose to leave it (`useEndDemoOnArrival`).
 */
export function AuthLayout({
  children,
  footer,
  demo,
  isSubmitting,
}: {
  children: ReactNode;
  footer: ReactNode;
  demo: ComponentProps<typeof TryDemoOption>["demo"];
  /** True while the page's own form is being submitted. */
  isSubmitting: boolean;
}) {
  useEndDemoOnArrival();

  return (
    <div className="flex min-h-screen flex-col items-center bg-neutral-50 px-5 py-10 text-neutral-950">
      {/*
        Inert while the demo starts: following a link would unmount the page,
        which then never opens the app or shows a failure.
      */}
      <div className="flex w-full flex-col items-center" inert={demo.isStarting}>
        <LogoLink tone="onLight" />

        <main className="mt-12 w-full max-w-sm rounded-3xl border border-neutral-200/80 bg-white p-7 shadow-sm">
          {children}
        </main>

        <p className="mt-6 text-sm text-neutral-700 in-inert:opacity-60">{footer}</p>
      </div>

      <TryDemoOption demo={demo} disabled={isSubmitting} />
    </div>
  );
}
