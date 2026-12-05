import { useEffect, useState, type CSSProperties } from "react";
import { Link, useNavigate } from "react-router";
import {
  ArrowRight,
  HeartPulse,
  History,
  Layers,
  Loader2,
  Mail,
  Radar,
  Waypoints,
  type LucideIcon,
} from "lucide-react";

import { pingHealth } from "@/api/health";
import { useSession } from "@/auth/useSession";
import { ProductShowcase } from "@/components/landing/ProductShowcase";
import { SectionIntro } from "@/components/landing/SectionIntro";
import { CONTAINER, FOCUS_RING } from "@/components/landing/styles";
import { TechStackStrip } from "@/components/landing/TechStackStrip";
import { useReveal } from "@/components/landing/useReveal";
import { Button } from "@/components/ui/button";
import { APP_PATH, type AppRouteState } from "@/lib/app-route";
import { BRAND_GLYPHS, type BrandGlyph } from "@/lib/brand-glyphs";
import { CONTACT_LINKS } from "@/lib/contact-links";
import { startDemo } from "@/lib/demo";
import { FEATURES, type Feature } from "@/lib/landing-copy";
import { revealDelay } from "@/lib/reveal";
import { cn } from "@/lib/utils";

const SOURCE_REPO_URL = "https://github.com/Coder-Vis13/pm-app";

const FEATURE_ICONS: Record<Feature["id"], LucideIcon> = {
  plan: Waypoints,
  health: HeartPulse,
  insights: Radar,
  history: History,
};

/** Stagger for the hero's entrance. */
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/**
 * `settingUp`: signing in and setting up the Demo Workspace.
 * `awaitingSession`: set up; waiting for the session to reach the AuthProvider.
 */
type DemoStatus = "idle" | "settingUp" | "awaitingSession" | "error";

/** Public landing page at `/` (DM-1, DM-2, DM-3; ticket 16). */
export function LandingPage() {
  const navigate = useNavigate();
  const { isAnonymous } = useSession();
  const [status, setStatus] = useState<DemoStatus>("idle");
  const [appState, setAppState] = useState<AppRouteState>({});
  const pageRef = useReveal<HTMLDivElement>();

  // Wake a sleeping backend so the app loads faster.
  useEffect(() => {
    void pingHealth();
  }, []);

  // Navigate once the new session has reached the AuthProvider, so the
  // `/app` session guard doesn't bounce the visitor back here.
  useEffect(() => {
    if (status === "awaitingSession" && isAnonymous) navigate(APP_PATH, { state: appState });
  }, [status, isAnonymous, navigate, appState]);

  const isWorking = status === "settingUp" || status === "awaitingSession";
  // DM-2: an anonymous session continues its demo instead of starting one.
  const showContinue = isAnonymous && status === "idle";

  const handleTryDemo = async () => {
    if (isWorking) return;
    setStatus("settingUp");
    try {
      const { projectId } = await startDemo();
      setAppState({ projectId });
      setStatus("awaitingSession");
    } catch {
      setStatus("error");
    }
  };

  const primaryClass =
    "landing-cta group/cta relative h-11 overflow-hidden rounded-xl px-5 text-[15px] shadow-[0_1px_2px_rgb(var(--brand-shadow)/0.2),inset_0_1px_0_rgb(255_255_255/0.12)]";

  return (
    <div ref={pageRef} className="relative isolate min-h-screen overflow-x-clip bg-white text-neutral-950">
      {/* A barely-there warm wash at the top of the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[640px] bg-[radial-gradient(60%_60%_at_50%_0%,var(--color-brand-50)_0%,transparent_100%)]"
      />

      <header className={cn(CONTAINER, "relative flex items-center justify-between py-5")}>
        <Link
          to="/"
          className={cn(
            "flex items-center gap-2 rounded-md text-[15px] font-semibold tracking-tight",
            FOCUS_RING,
          )}
        >
          <Layers className="size-[18px] text-brand-600" strokeWidth={2} aria-hidden />
          Flowsight
        </Link>
        <a
          href={SOURCE_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "flex items-center gap-2 rounded-md px-2 py-1 text-sm text-neutral-600 hover:text-brand-600",
            FOCUS_RING,
          )}
        >
          <BrandIcon icon="github" className="size-4" />
          Source
        </a>
      </header>

      <main className="relative">
        {/* Hero */}
        <section className={cn(CONTAINER, "flex flex-col items-center pt-12 text-center sm:pt-16")}>
          <p
            className="landing-enter inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white/70 py-1 pr-3 pl-2.5 text-[13px] text-neutral-600 shadow-[0_1px_2px_rgb(0_0_0/0.03)] backdrop-blur-sm"
            style={delay(0)}
          >
            <span className="size-1.5 rounded-full bg-brand-500" aria-hidden />
            A portfolio project by Vismaya Gowda
          </p>

          <h1
            className="landing-enter mt-6 max-w-[15ch] text-[2.2rem] leading-[1.06] sm:leading-[1.04] font-semibold tracking-[-0.035em] text-balance sm:text-6xl md:text-7xl"
            style={delay(80)}
          >
            Know what&rsquo;s waiting{" "}
            <span className="block bg-linear-to-br from-neutral-950 from-30% to-brand-700 bg-clip-text text-transparent">
              before <span className="whitespace-nowrap">stand-up does.</span>
            </span>
          </h1>

          <p
            className="landing-enter mt-6 max-w-[36rem] text-[17px] leading-relaxed text-pretty text-neutral-600 sm:text-lg"
            style={delay(160)}
          >
            <strong className="font-medium text-neutral-900">Flowsight</strong> plans Projects,
            Sections, Tasks and Dependencies like the tools you know, then reads each
            Task&rsquo;s history to show where work is waiting, changing hands, or splitting someone&rsquo;s
            focus.
          </p>

          <div
            className="landing-enter mt-9 flex flex-col items-center gap-3"
            style={delay(240)}
          >
            <div className="flex flex-wrap items-center justify-center gap-3">
              {showContinue ? (
                <Button size="lg" className={primaryClass} onClick={() => navigate(APP_PATH)}>
                  Continue your demo
                  <ArrowRight className="landing-cta-arrow" aria-hidden />
                </Button>
              ) : (
                <Button
                  size="lg"
                  className={primaryClass}
                  onClick={handleTryDemo}
                  disabled={isWorking}
                >
                  {isWorking && <Loader2 className="animate-spin" aria-hidden />}
                  {isWorking
                    ? "Setting up your demo workspace…"
                    : status === "error"
                      ? "Retry"
                      : "Try the demo — no sign-up"}
                  {!isWorking && <ArrowRight className="landing-cta-arrow" aria-hidden />}
                </Button>
              )}
              <a
                href={SOURCE_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  "inline-flex h-11 items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 text-[15px] font-medium text-neutral-800 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:bg-neutral-50 hover:text-brand-600",
                  FOCUS_RING,
                )}
              >
                <BrandIcon icon="github" className="size-4" />
                View the source
              </a>
            </div>
            {status === "error" ? (
              <p role="alert" className="text-sm text-destructive">
                Couldn't start the demo. Please try again.
              </p>
            ) : (
              !showContinue && (
                <p className="text-sm text-neutral-500">
                  Your own private Demo Workspace with sample data. Deleted after 7 days.
                </p>
              )
            )}
          </div>
        </section>

        {/* Product visual */}
        <section aria-label="Product screenshots" className="px-4 pt-14 sm:px-8 sm:pt-16">
          <div className="landing-settle" style={delay(380)}>
            <ProductShowcase />
          </div>
        </section>

        {/* What it does */}
        <section aria-labelledby="features-heading" className={cn(CONTAINER, "pt-24 sm:pt-28")}>
          <SectionIntro
            id="features-heading"
            eyebrow="What it does"
            title="Plan the work. Then see how it actually flows."
          >
            Four pieces, all live in the demo, on a Project with weeks of Task History behind it.
          </SectionIntro>

          <ul className="mt-12 grid gap-4 sm:grid-cols-2">
            {FEATURES.map(({ id, title, description }, i) => {
              const Icon = FEATURE_ICONS[id];
              return (
                <li key={title} data-reveal style={revealDelay((i % 2) * 90)}>
                  <div className="landing-card relative h-full rounded-2xl border border-neutral-200/80 bg-white p-6 sm:p-7">
                    <span className="grid size-9 place-items-center rounded-lg border border-brand-100 bg-brand-50 text-brand-600">
                      <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                    </span>
                    <h3 className="mt-5 text-[17px] font-semibold tracking-tight">{title}</h3>
                    <p className="mt-2 text-[15px] leading-relaxed text-pretty text-neutral-600">
                      {description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Built with */}
        <section aria-labelledby="stack-heading" className={cn(CONTAINER, "pt-24 sm:pt-28")}>
          <SectionIntro
            id="stack-heading"
            eyebrow="Built with"
            title="Typed from the database to the button."
          >
            React signs in through Supabase Auth and does everything else through an Express API,
            which checks every request and owns the business logic and every query to Supabase
            Postgres. The browser never touches the database directly.
          </SectionIntro>
          <div className="mt-10">
            <TechStackStrip />
          </div>
        </section>
      </main>

      <footer className={cn(CONTAINER, "relative mt-24 pb-10 sm:mt-28")}>
        <div
          data-reveal
          className="flex flex-col items-center gap-6 border-t border-neutral-200 pt-10 text-center"
        >
          <p className="max-w-2xl text-lg leading-relaxed text-balance text-neutral-800">
            Built by Vismaya Gowda — open to opportunities, and I&rsquo;d love to hear from you.
          </p>
          <ul className="flex items-center gap-2">
            {CONTACT_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  aria-label={link.label}
                  title={link.label}
                  {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  className={cn(
                    "landing-social grid size-10 place-items-center rounded-full border border-neutral-200 bg-white text-neutral-600 hover:text-brand-600",
                    FOCUS_RING,
                  )}
                >
                  {link.icon === "mail" ? (
                    <Mail className="size-[18px]" strokeWidth={1.75} aria-hidden />
                  ) : (
                    <BrandIcon icon={link.icon} className="size-[17px]" />
                  )}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-xs text-neutral-500">
            Flowsight is a portfolio project. Schema, API, UI and demo by one person, with
            care.
          </p>
        </div>
      </footer>
    </div>
  );
}

function BrandIcon({ icon, className }: { icon: BrandGlyph; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("shrink-0", className)}>
      <path d={BRAND_GLYPHS[icon]} fill="currentColor" />
    </svg>
  );
}
