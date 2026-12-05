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
import { InsightsBand } from "@/components/landing/InsightsBand";
import { ProductShowcase } from "@/components/landing/ProductShowcase";
import { SectionIntro } from "@/components/landing/SectionIntro";
import { CONTAINER, FOCUS_RING } from "@/components/landing/styles";
import { TaskLens } from "@/components/landing/TaskLens";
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

/** Each feature's coloured icon tile (revision 2). */
const FEATURE_TILES: Record<Feature["id"], string> = {
  plan: "from-brand-500 to-brand-700",
  health: "from-emerald-500 to-emerald-700",
  insights: "from-amber-500 to-orange-600",
  history: "from-sky-500 to-blue-700",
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
    "landing-cta group/cta relative h-12 overflow-hidden rounded-xl bg-linear-to-br from-brand-500 to-brand-700 px-5 text-[15px] shadow-[0_12px_32px_-12px_rgb(var(--brand-shadow)/0.7),inset_0_1px_0_rgb(255_255_255/0.18)] hover:from-brand-600 hover:to-brand-800";

  return (
    <div ref={pageRef} className="relative isolate min-h-screen overflow-x-clip bg-white text-neutral-950">
      {/* The hero's burgundy, rose and peach aurora, under a fine grain. */}
      <div
        aria-hidden
        className="landing-grain pointer-events-none absolute inset-x-0 top-0 -z-10 h-[1400px] overflow-hidden lg:h-[980px]"
      >
        <div className="landing-aurora absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-64 bg-linear-to-b from-transparent to-white" />
      </div>

      <header className={cn(CONTAINER, "relative flex items-center justify-between py-5")}>
        <Link
          to="/"
          className={cn(
            "flex items-center gap-2.5 rounded-md text-[16px] font-semibold tracking-tight",
            FOCUS_RING,
          )}
        >
          <span className="grid size-7 place-items-center rounded-lg bg-linear-to-br from-brand-500 to-brand-700 text-white shadow-sm">
            <Layers className="size-4" strokeWidth={2} aria-hidden />
          </span>
          Flowsight
        </Link>
        <a
          href={SOURCE_REPO_URL}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "flex items-center gap-2 rounded-md px-2 py-1 text-sm font-medium text-neutral-800 hover:text-brand-600",
            FOCUS_RING,
          )}
        >
          <BrandIcon icon="github" className="size-4" />
          Source
        </a>
      </header>

      <main className="relative">
        {/* Hero: the pitch, and one real Atlas Task as the product visual. */}
        <section
          className={cn(
            CONTAINER,
            "grid items-center gap-12 pt-8 pb-16 sm:pt-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14 lg:pb-20",
          )}
        >
          <div className="flex flex-col items-start">
            <h1
              className="landing-enter text-[2.9rem] leading-[0.98] font-semibold tracking-[-0.045em] text-balance text-neutral-950 sm:text-7xl lg:text-[5.25rem]"
              style={delay(0)}
            >
              Not just what&rsquo;s late.{" "}
              <span className="landing-headline-accent block pb-1">Why it&rsquo;s late.</span>
            </h1>

            <p
              className="landing-enter mt-7 max-w-[34rem] text-lg leading-relaxed text-pretty text-neutral-800 sm:text-xl"
              style={delay(100)}
            >
              <strong className="font-semibold text-neutral-950">Flowsight</strong> plans
              Projects, Sections, Tasks and Dependencies like the tools you know. Then it reads
              Task History to show where the time went: work sitting Idle, Tasks left without an
              Assignee, and Members whose Focus is spread across unusually many In Progress Tasks
              or Tasks Started.
            </p>

            <div className="landing-enter mt-9 flex flex-col items-start gap-3" style={delay(200)}>
              <div className="flex flex-wrap items-center gap-3">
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
                      ? "Setting up your Demo Workspace…"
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
                    "inline-flex h-12 items-center gap-2 rounded-xl border border-white bg-white/75 px-4 text-[15px] font-medium text-neutral-900 shadow-[0_1px_2px_rgb(0_0_0/0.05)] backdrop-blur hover:bg-white hover:text-brand-600",
                    FOCUS_RING,
                  )}
                >
                  <BrandIcon icon="github" className="size-4" />
                  View the source
                </a>
              </div>
              {status === "error" ? (
                <p role="alert" className="text-sm font-medium text-destructive">
                  Couldn't start the demo. Please try again.
                </p>
              ) : (
                !showContinue && (
                  <p className="text-sm text-neutral-800">
                    Your own private Demo Workspace with sample data. Deleted after 7 days.
                  </p>
                )
              )}
            </div>
          </div>

          <div className="landing-settle w-full" style={delay(320)}>
            <TaskLens />
          </div>
        </section>

        <InsightsBand />

        {/* What it does: the intro beside a real screen from the demo, then the four features. */}
        <section aria-labelledby="features-heading" className="landing-features relative isolate pt-16 sm:pt-20">
          <div className={CONTAINER}>
            <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-12">
              <SectionIntro
                id="features-heading"
                eyebrow="What it does"
                title="Plan the work. Then see how it actually flows."
                className="lg:mx-0 lg:text-left"
              >
                Everything here runs on a Project with weeks of real Task History behind it.
              </SectionIntro>

              <div role="group" aria-label="Product screenshots" data-reveal>
                <ProductShowcase />
              </div>
            </div>

            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ id, title, description }, i) => {
                const Icon = FEATURE_ICONS[id];
                return (
                  <li key={title} data-reveal style={revealDelay(i * 80)}>
                    <div className="landing-card relative h-full rounded-3xl border border-neutral-200/70 bg-white/80 p-5 backdrop-blur-md">
                      <span
                        className={cn(
                          "grid size-10 place-items-center rounded-xl bg-linear-to-br text-white shadow-[0_8px_18px_-8px_rgb(var(--brand-shadow)/0.45)]",
                          FEATURE_TILES[id],
                        )}
                      >
                        <Icon className="size-5" strokeWidth={2} aria-hidden />
                      </span>
                      <h3 className="mt-4 text-base font-semibold tracking-tight">{title}</h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-pretty text-neutral-700">
                        {description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Built with */}
        <section aria-labelledby="stack-heading" className={cn(CONTAINER, "pt-14 sm:pt-16")}>
          <h2
            id="stack-heading"
            data-reveal
            className="text-center text-sm font-semibold tracking-wide text-brand-600 uppercase"
          >
            Built with
          </h2>
          <div className="mt-6">
            <TechStackStrip />
          </div>
        </section>
      </main>

      <footer className="landing-footer relative isolate mt-10 overflow-hidden py-10 sm:mt-12">
        <div data-reveal className={cn(CONTAINER, "flex flex-col items-center gap-6 text-center")}>
          <p className="max-w-2xl text-xl leading-relaxed font-medium text-balance text-neutral-900">
            Built by Vismaya Gowda — open to opportunities, and I&rsquo;d love to hear from you.
          </p>
          <ul className="flex items-center gap-2.5">
            {CONTACT_LINKS.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  aria-label={link.label}
                  title={link.label}
                  {...(link.external ? { target: "_blank", rel: "noreferrer" } : {})}
                  className={cn(
                    "landing-social grid size-11 place-items-center rounded-full border border-white bg-white/85 text-neutral-700 shadow-sm backdrop-blur hover:text-brand-600",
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
        </div>
      </footer>
    </div>
  );
}

function BrandIcon({ icon, className }: { icon: BrandGlyph; className?: string }) {
  return (
    <svg viewBox={BRAND_GLYPHS[icon].viewBox} aria-hidden className={cn("shrink-0", className)}>
      <path d={BRAND_GLYPHS[icon].path} fill="currentColor" />
    </svg>
  );
}
