# 16: Redesign the landing page for recruiters

**What to build:** A recruiter lands on `/` and, within about ten seconds, knows what Flowsight is, what it can do, how it was built and who built it, and can open the demo in one click. The page should feel like a polished, modern SaaS product page with real personality, built as a student portfolio project by someone who clearly knows the PM-tool space.

## Look and feel (from the owner, 2026-12-05)

- **Beautiful, minimalist, clutter-free.** Mostly a clean, light page: white and warm-tinted neutrals, lots of whitespace, few sections.
- **Colour is used with restraint.** Use the app's burgundy brand palette (ticket 17), the same as the real app, but as an accent, never as large flat fills that overpower the page. Good places for it: the primary button, link text, small icon accents, a faint tinted glow or gradient behind the product visual, and focus rings. No big burgundy sections or saturated backgrounds.
- **Modern, cool and stylish, but not jarring, bold or distracting.** Use confident typography: a large, tight-tracked headline in the app's Geist font with a calm, readable body. Give it subtle depth (soft shadows, hairline borders, faint gradients) instead of loud colour or heavy graphics.
- **Real personality.** It should not read as a generic template. Get personality from considered details: a distinctive headline, a product visual that feels alive, small delightful micro-interactions, and a warm, human footer line.
- **Super smooth, satisfying animations.** Examples:
  - a staggered fade, slide-up and soft de-blur entrance for the hero
  - sections and feature blocks that reveal as they scroll into view (IntersectionObserver)
  - a product screenshot that rises into place with a gentle perspective or scale settle
  - hover lift on feature cards
  - tech icons that turn from monochrome to colour on hover
  - a subtle shine or arrow nudge on the primary button

  Use CSS transitions and keyframes plus `tw-animate-css` only, with no new animation library. Use easing curves that feel premium (e.g. `cubic-bezier(0.16, 1, 0.3, 1)`). Animate only `transform`, `opacity` and `filter`, so nothing janks. Every animation is turned off under `prefers-reduced-motion`, and the content stays fully visible without JavaScript-driven reveals in that case.
- **Inspiration:** Linear's landing page (linear.app). Borrow its spirit: restraint, a realistic product visual as the hero illustration, neutral chrome with colour saved for accents, and short, specific copy. **Do not copy** its layout, wording, gradients or any other asset.

## Copy

- Well-written and easy to follow for someone who has never heard of the app. Every section says what it is and why it matters, in plain sentences.
- **Not dumbed-down.** Recruiters probably use PM tools (Jira, Linear, Asana) themselves. Use the real vocabulary of the space with confidence, where it is accurate: dependencies, blockers, handoffs, status workflow, at-risk projects, wait time, handoffs, triage (but where the glossary says to avoid a term, e.g. "audit trail" or "owner", the glossary wins). The page should show the builder understands how product teams actually run work.
- Keep the glossary's vocabulary (`docs/glossary.md`): Workspace, Project, Section, Task, Dependency, Project Health, Insight, Task History. One concrete technical detail is fine where it earns its place.
- Short and specific, with no marketing filler (no testimonials, pricing, logo walls or invented stats).

## Page structure, in order

- **Hero:** the app name, a clear one-line pitch and a short supporting sentence. The primary **Try the demo — no sign-up** button keeps its helper text. The GitHub source link (`https://github.com/Coder-Vis13/pm-app`) is a secondary action.
- **Product visual:** a real screenshot (or two) of the Atlas Mobile Launch demo, such as the project overview with Project Health and Workflow Signals, or the task table. Frame it neatly, e.g. in a minimal browser-window frame with a soft shadow and a faint brand-tinted glow. Use real screenshots, not mock-ups. Capture them at 2x (retina) from the running app, save them as optimised WebP, and give them explicit width and height so the layout doesn't jump.
- **What it does:** 3–4 short feature blocks:
  - Projects, Sections & Dependencies
  - Project Health
  - Insights (Waiting, Handoff, Focus, from Task History)
  - Task History & Activity

  Each block has an icon, a title and one or two sentences.
- **Built with:** a neat horizontal strip of **tool icons, not words**: React, TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Node.js, Express, Supabase and PostgreSQL.
  - Use brand SVG logos, e.g. from Simple Icons, inlined or as local assets with no runtime CDN.
  - Each icon has an accessible label and a hover tooltip with the tool's name.
  - The icons share a size and spacing, are monochrome by default and turn to brand colour on hover, and wrap neatly on small screens.
  - One optional short line can describe the architecture, e.g. "React talks only to an Express API; the API owns auth, business logic and Supabase access."
- **Footer:** a short, friendly line inviting people to reach out, such as "Built by Vismaya Gowda — open to opportunities, I'd love to hear from you." It has icon links to:
  - GitHub: https://github.com/Coder-Vis13
  - LinkedIn: https://www.linkedin.com/in/vismayagowda-cse450612bb
  - Email: `mailto:vismaya013@gmail.com`

The page is short: about two to three scrolls from top to bottom on desktop.

The app is light-only (ticket 17 has no dark mode), so the landing page is light-only too.

Existing behaviour stays as it is: DM-2 (**Continue your demo** for an anonymous session), DM-3 (the background `/health` ping), and the demo button's working, error and retry states. The spec's DM-1, which currently says "one screen, no scrolling, no marketing sections", is updated to describe the new page.

**Blocked by:** 17 (done)

**Status:** done

- [x] Uses the brand palette from ticket 17 with restraint: `#7E273A` for the primary button and link text, `#6A1D2E` for button hover, and brand-50 … brand-900 for accents only. No large saturated fills; the page reads as mostly clean and light.
- [x] Hero shows the name, the pitch, the Try the demo / Continue your demo button with its helper text, and the GitHub source link
- [x] Real Atlas Mobile Launch screenshot(s) shown in a clean frame; images optimised (WebP, 2x) and sized so the layout doesn't jump while they load
- [x] 3–4 feature blocks in glossary vocabulary, with copy that is clear to a newcomer yet fluent in PM-tool lingo
- [x] Tech stack is a horizontal strip of tool icons (no text list), each with an accessible label and tooltip, wrapping cleanly on mobile
- [x] Footer has the reach-out line and working GitHub, LinkedIn and email links (external links open in a new tab)
- [x] Smooth entrance, scroll-reveal and hover animations as described; transform, opacity and filter only; all turned off under `prefers-reduced-motion`; no new animation dependency
- [x] Has its own personality, is inspired by but not copied from Linear, and is not jarring or loud
- [x] Desktop page height is about two to three scrolls; the layout works at mobile, tablet and desktop widths
- [x] DM-2, DM-3 and the demo working, error and retry states still behave as before
- [x] Accessible: semantic headings, visible focus states, AA contrast, alt text on screenshots
- [x] DM-1 in `docs/features/demo-mode/spec.md` is updated to describe the new landing page
- [x] `npm run lint` (0 errors, 0 warnings) and `npm run build` pass
- [x] Checked in the browser at desktop and mobile widths

## Comments

**2026-12-05: tech icons are hover-only.** The "Built with" icons are no longer focusable, so their tooltip shows on hover only. Each icon does nothing when activated, so making all ten focusable added ten empty tab stops between the hero and the footer. Screen readers still announce each tool by its `aria-label` as they read the list.

**2026-12-05: review fixes.** Copy checked against the glossary: Project Health now names everything its Health Score counts (Waiting, Blocked and Overdue Tasks, Tasks with Open Dependencies, low Progress); Focus is described as being spread across In Progress Tasks or Tasks Started, not as workload; "owners" became Assignees and Unassigned Gaps; Task History is no longer called an audit trail, which could be confused with the Audit Chain. The architecture line now says the browser signs in through Supabase Auth itself. Header Source and View the source links turn brand-600 on hover.
