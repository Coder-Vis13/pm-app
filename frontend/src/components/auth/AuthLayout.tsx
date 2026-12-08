import type { ReactNode } from "react";

import { useEndDemoOnArrival } from "@/components/auth/useEndDemoOnArrival";
import { LogoLink } from "@/components/brand/LogoLink";

/** The shared frame of `/signup` and `/login`: logo, card, then the lines underneath. */
export function AuthLayout({
  children,
  footer,
  secondary,
}: {
  children: ReactNode;
  footer: ReactNode;
  secondary: ReactNode;
}) {
  useEndDemoOnArrival();

  return (
    <div className="flex min-h-screen flex-col items-center bg-neutral-50 px-5 py-10 text-neutral-950">
      <LogoLink tone="onLight" />

      <main className="mt-12 w-full max-w-sm rounded-3xl border border-neutral-200/80 bg-white p-7 shadow-sm">
        {children}
      </main>

      <p className="mt-6 text-sm text-neutral-700">{footer}</p>
      {secondary}
    </div>
  );
}
